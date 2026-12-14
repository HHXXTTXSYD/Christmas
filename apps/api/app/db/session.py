from contextlib import AsyncExitStack

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.config import cfg

engine = create_async_engine(cfg.database_url, pool_pre_ping=True)
Session = async_sessionmaker(engine, expire_on_commit=False, autoflush=False)


async def session():
    async with AsyncExitStack() as rollback:
        async with Session.begin() as db:
            db.info["rollback"] = rollback
            yield db
        # Disarm compensating actions only after the DB commit succeeds.
        rollback.pop_all()
