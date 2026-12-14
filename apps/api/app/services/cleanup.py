from datetime import timedelta

from sqlalchemy import delete, select
from starlette.concurrency import run_in_threadpool as run

from app.core.utils import now
from app.db import session as database
from app.integrations import media
from app.models.entities import Asset, Creator, Event, Gift, Report


async def cleanup():
    async with database.Session.begin() as db:
        for g in await db.scalars(select(Gift).with_for_update()):
            expired = (
                g.status == "deleted" or g.expires.replace(tzinfo=now().tzinfo) <= now()
            )
            refs = g.draft.get("asset_ids", []) + (g.snapshot or {}).get(
                "asset_ids", []
            )
            for a in await db.scalars(select(Asset).where(Asset.gift == g.id)):
                if (
                    expired
                    or a.id not in refs
                    and a.created.replace(tzinfo=now().tzinfo)
                    < now() - timedelta(hours=1)
                ):
                    await run(media.remove, a.id)
                    await run(media.remove, a.id + "-s")
                    await db.delete(a)
            if expired:
                await db.execute(delete(Report).where(Report.gift == g.id))
                await db.flush()
                await db.delete(g)
        await db.execute(
            delete(Event).where(Event.created < now() - timedelta(days=30))
        )
        await db.execute(
            delete(Creator).where(
                Creator.expires < now(), ~Creator.id.in_(select(Gift.owner))
            )
        )
