from sqlalchemy import func, select

from app.core.utils import now
from app.models.entities import Asset, Creator, Gift


async def active_creator(db, key):
    return await db.scalar(
        select(Creator.id).where(Creator.id == key, Creator.expires > now())
    )


async def owned(db, key, id):
    return await db.scalar(
        select(Gift)
        .where(
            Gift.id == id,
            Gift.owner == key,
            Gift.status != "deleted",
            Gift.expires > now(),
        )
        .with_for_update()
    )


async def published(db, slug):
    return await db.scalar(
        select(Gift).where(
            Gift.slug == slug, Gift.status == "published", Gift.expires > now()
        )
    )


async def list_owned(db, key):
    return await db.scalars(
        select(Gift)
        .where(Gift.owner == key, Gift.expires > now(), Gift.status != "deleted")
        .order_by(Gift.expires.desc())
    )


async def assets(db, gift_id):
    return set(await db.scalars(select(Asset.id).where(Asset.gift == gift_id)))


async def contains_asset(db, gift_id, aid):
    return await db.scalar(
        select(Asset.id).where(Asset.gift == gift_id, Asset.id == aid)
    )


async def storage_size(db):
    return await db.scalar(select(func.sum(Asset.size))) or 0
