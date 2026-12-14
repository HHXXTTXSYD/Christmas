import asyncio
import os
from pathlib import Path

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from alembic import command


@pytest.fixture(scope="session")
def application(tmp_path_factory):
    root = tmp_path_factory.mktemp("gift-api")
    url = (
        os.environ.get("TEST_DB")
        or "sqlite+aiosqlite:///" + (root / "test.db").as_posix()
    )
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("DATABASE_URL", url)
        patch.setenv("BUCKET", "")
        patch.setenv("PRODUCTION", "false")
        patch.setenv("ORIGIN", "http://localhost:13137")
        patch.setenv("STORAGE_MB", "1024")
        patch.setenv("PAYMENT_MODE", "off")
        from app.core.config import cfg
        from app.db import session
        from app.main import app

        assert cfg.database_url == url and not cfg.bucket and not cfg.production
        engine = create_async_engine(url, poolclass=NullPool)
        patch.setattr(
            session,
            "Session",
            async_sessionmaker(engine, expire_on_commit=False, autoflush=False),
        )
        command.upgrade(
            Config(str(Path(__file__).resolve().parents[1] / "alembic.ini")), "head"
        )
        yield app
        asyncio.run(engine.dispose())


@pytest.fixture
def isolated(application, tmp_path, monkeypatch):
    from app.core import security
    from app.core.config import cfg
    from app.integrations import media

    security.limits.clear()
    monkeypatch.setattr(media, "root", tmp_path)
    return {"origin": cfg.origin}


# Separate cookie jars. Skip lifespan workers here so cleanup cannot race a request.
@pytest.fixture
def client(application, isolated):
    c = TestClient(application, headers=isolated)
    yield c
    c.close()


@pytest.fixture
def other(application, isolated):
    c = TestClient(application, headers=isolated)
    yield c
    c.close()


@pytest.fixture
def gift(client):
    res = client.post("/api/v1/gifts")
    assert res.status_code == 200
    return "/api/v1/gifts/" + res.json()["id"]
