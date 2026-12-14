from fastapi import APIRouter
from sqlalchemy import select
from starlette.concurrency import run_in_threadpool as run

from app.api.dependencies import DB
from app.core.config import cfg
from app.integrations import media
from app.models.entities import Gift

api = APIRouter()


@api.get("/health/live")
async def health():
    return {"ok": True}


@api.get("/health/ready")
async def ready(db: DB):
    await db.execute(select(Gift.id).limit(1))
    if cfg.bucket:
        await run(media.store.head_bucket, Bucket=cfg.bucket)
    return {"ok": True}


@api.get("/templates")
async def templates():
    return {
        "themes": [
            {"id": "pine", "name": "松林暖金"},
            {"id": "snow", "name": "银雪星夜"},
        ],
        "version": 1,
        "limit": 3,
        "price_minor": 0,
        "contact": cfg.contact,
    }
