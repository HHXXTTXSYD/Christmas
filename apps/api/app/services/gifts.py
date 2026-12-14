from datetime import timedelta

from fastapi import HTTPException, Response
from starlette.concurrency import run_in_threadpool as run

from app.core.config import cfg
from app.core.security import access, cookie, digest, limit, ph, unlock
from app.core.utils import now, token
from app.integrations import media
from app.models.entities import Asset, Creator, Event, Gift, Report
from app.repositories import gifts as repo
from app.schemas.gifts import Content


async def owner(db, r, response=None):
    key = digest(r.cookies.get("creator", ""))
    if await repo.active_creator(db, key):
        return key
    if response is None:
        raise HTTPException(401, "请用制作礼物的原浏览器打开")
    raw = token()
    cookie(response, "creator", raw, 90 * 86400)
    key = digest(raw)
    db.add(Creator(id=key, expires=now() + timedelta(days=90)))
    await db.flush()
    return key


async def mine(db, r, id):
    key = await owner(db, r)
    g = await repo.owned(db, key, id)
    if not g:
        raise HTTPException(404, "未找到礼物或已过期")
    return g


async def live(db, slug):
    g = await repo.published(db, slug)
    if not g:
        raise HTTPException(404, "礼物已过期、被撤回或链接有误")
    return g


def event(db, r, kind, g=None):
    db.add(
        Event(
            kind=kind,
            visitor=digest(r.state.visitor),
            gift=g.id if g else None,
        )
    )


def view(g):
    return dict(
        **g.draft,
        id=g.id,
        status=g.status,
        revision=g.revision,
        slug=g.slug if g.status == "published" else "",
        locked=bool(g.password),
        expires=g.expires.replace(tzinfo=now().tzinfo),
    )


def version(g, v):
    if g.revision != v:
        raise HTTPException(409, "内容已有更新，请刷新后重试")
    g.revision += 1


async def update(db, g, d):
    version(g, d.revision)
    draft = {**g.draft, **d.model_dump(exclude={"revision"}, exclude_unset=True)}
    ids = draft["asset_ids"]
    owned = await repo.assets(db, g.id)
    if len(set(ids)) != len(ids) or not set(ids) <= owned:
        raise HTTPException(422, "照片不可用")
    g.draft = draft


async def publish(g, d):
    version(g, d.revision)
    if not g.draft["recipient"].strip() or not g.draft["message"].strip():
        raise HTTPException(422, "请填写收礼人和祝福")
    g.snapshot = g.draft.copy()
    g.password = await run(ph.hash, d.passcode) if d.passcode else None
    g.status = "published"
    g.expires = now() + timedelta(days=30)


async def upload(db, g, file):
    limit(g.id, 12)
    limit(g.owner, 24)
    if len(await repo.assets(db, g.id)) >= 20:
        raise HTTPException(413, "照片暂存已满，请稍后再试")
    data = await file.read(10485761)
    if len(data) > 10485760:
        raise HTTPException(413, "单张照片不能超过 10 MB")
    full, small = await run(media.encode, data, file.content_type)
    size = len(full) + len(small)
    if await repo.storage_size(db) + size > cfg.storage_mb * 1048576:
        raise HTTPException(413, "存储空间不足")
    a = Asset(id=token(), gift=g.id, size=size)
    db.add(a)
    await db.flush()
    # Register before writing: even a failed put may have created the object.
    db.info["rollback"].push_async_callback(run, media.discard_pair, a.id)
    await run(media.save, a.id, full)
    await run(media.save, a.id + "-s", small)
    return {"asset_id": a.id, "url": f"/api/v1/gifts/{g.id}/assets/{a.id}"}


async def photo(db, g, aid, small):
    if not await repo.contains_asset(db, g.id, aid):
        raise HTTPException(404, "照片不存在")
    return Response(
        await run(media.read, aid + ("-s" if small else "")), media_type="image/webp"
    )


async def create(db, r, res, template_id):
    key = await owner(db, r, res)
    limit(("new", key), 15)
    g = Gift(
        owner=key,
        draft=Content(
            recipient="", sender="", message="", template_id=template_id
        ).model_dump(),
        expires=now() + timedelta(days=7),
    )
    db.add(g)
    await db.flush()
    event(db, r, "create_start", g)
    return view(g)


async def listing(db, r):
    if not r.cookies.get("creator"):
        return []
    key = await owner(db, r)
    return [view(g) for g in await repo.list_owned(db, key)]


async def get(id, db, r):
    return view(await mine(db, r, id))


async def patch(id, d, db, r):
    g = await mine(db, r, id)
    await update(db, g, d)
    event(db, r, "draft_saved", g)
    return view(g)


async def add_asset(id, file, db, r):
    g = await mine(db, r, id)
    result = await upload(db, g, file)
    event(db, r, "asset_uploaded", g)
    return result


async def detach(id, aid, revision, db, r):
    g = await mine(db, r, id)
    if aid not in g.draft["asset_ids"]:
        raise HTTPException(404, "草稿中没有这张照片")
    version(g, revision)
    g.draft = {**g.draft, "asset_ids": [a for a in g.draft["asset_ids"] if a != aid]}
    return view(g)


async def private(id, aid, r, db, small):
    return await photo(db, await mine(db, r, id), aid, small)


async def publish_gift(id, d, r, db):
    g = await mine(db, r, id)
    await publish(g, d)
    event(db, r, "gift_published", g)
    return {**view(g), "share_url": cfg.origin + "/g/" + g.slug}


async def revoke(id, r, db):
    g = await mine(db, r, id)
    g.status = "revoked"
    g.snapshot = g.password = None
    g.slug = token()
    await db.flush()
    return view(g)


async def delete_gift(id, r, db):
    g = await mine(db, r, id)
    g.status = "deleted"
    g.snapshot = g.password = None
    g.draft = {}
    return {"ok": True}


async def public(slug, r, db):
    g = await live(db, slug)
    access(r, g)
    event(db, r, "gift_opened", g)
    return g.snapshot


async def shared(slug, aid, r, db, small):
    g = await live(db, slug)
    access(r, g)
    if aid not in g.snapshot["asset_ids"]:
        raise HTTPException(404, "无权查看")
    return await photo(db, g, aid, small)


async def unlock_gift(slug, d, r, res, db):
    limit(("unlock", slug), 6)
    await unlock(await live(db, slug), d.passcode, res)
    return {"ok": True}


async def events(d, r, db):
    event(db, r, d.kind, await live(db, d.slug) if d.slug else None)
    return {"ok": True}


async def report(d, r, db):
    g = await live(db, d.slug)
    limit(("report", g.id), 5)
    db.add(Report(gift=g.id, reason=d.reason))
    return {"ok": True}
