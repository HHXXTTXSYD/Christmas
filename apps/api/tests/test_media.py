import asyncio
from io import BytesIO

import pytest
from PIL import Image

from .helpers import DRAFT, error, picture, publish, upload


@pytest.mark.parametrize("fmt", ["JPEG", "PNG", "WEBP"])
def test_reencode_and_thumbnail(client, gift, fmt):
    aid = upload(client, gift, fmt=fmt, size=(2000, 1000))
    for query, dimensions in [("", (1600, 800)), ("?small=true", (400, 200))]:
        res = client.get(gift + "/assets/" + aid + query)
        assert res.status_code == 200 and res.headers["content-type"] == "image/webp"
        with Image.open(BytesIO(res.content)) as image:
            assert image.format == "WEBP" and image.size == dimensions
            assert not image.getexif()
    error(client.get(gift + "/assets/missing"), 404)


@pytest.mark.parametrize("kind", ["wrong_mime", "svg", "large", "pixels", "empty"])
def test_rejected_upload(client, gift, kind, tmp_path):
    if kind == "wrong_mime":
        file = ("a.jpg", picture()["file"][1], "image/jpeg")
    elif kind == "svg":
        file = ("a.svg", b"<svg/>", "image/svg+xml")
    elif kind == "large":
        file = ("a.png", bytes(10485761), "image/png")
    elif kind == "pixels":
        buf = BytesIO()
        Image.new("1", (5000, 4001)).save(buf, "PNG")
        file = ("a.png", buf.getvalue(), "image/png")
    else:
        file = ("a.png", b"", "image/png")
    error(
        client.post(gift + "/assets", files={"file": file}),
        413 if kind == "large" else 422,
    )
    assert not list(tmp_path.iterdir())


def test_limits_and_snapshot(client, other, gift):
    a, b, c, d = [upload(client, gift) for _ in range(4)]
    for ids in ([a, a], [a, b, c, d]):
        error(client.patch(gift, json={**DRAFT, "asset_ids": ids}), 422)
    url = publish(client, gift, ids=[b, a, c])
    assert other.get(url).json()["asset_ids"] == [b, a, c]
    error(other.get(url + "/assets/" + d), 404)
    path = gift + "/assets/" + a
    error(client.delete(path + "?revision=2"), 409)
    data = client.delete(path + "?revision=3").json()
    assert data["revision"] == 4 and data["asset_ids"] == [b, c]
    assert other.get(url + "/assets/" + a).status_code == 200
    assert client.post(gift + "/publish", json={"revision": 4}).status_code == 200
    error(other.get(url + "/assets/" + a), 404)
    assert other.get(url + "/assets/" + b).status_code == 200


def test_storage_budget(client, gift, monkeypatch, tmp_path):
    from app.core.config import cfg

    monkeypatch.setattr(cfg, "storage_mb", 0)
    error(client.post(gift + "/assets", files=picture()), 413)
    assert not list(tmp_path.iterdir())


def test_upload_rollback(client, gift, monkeypatch):
    from app.db.session import Session
    from app.integrations import media
    from app.repositories.gifts import assets

    def unavailable(*args):
        raise OSError("private backend detail")

    monkeypatch.setattr(media, "save", unavailable)
    res = client.post(gift + "/assets", files=picture())
    error(res, 500)
    assert "private backend detail" not in res.text

    async def verify():
        async with Session() as db:
            assert not await assets(db, gift.split("/")[-1])

    asyncio.run(verify())
