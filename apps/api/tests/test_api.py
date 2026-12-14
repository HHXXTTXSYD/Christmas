import asyncio
from datetime import timedelta
from types import SimpleNamespace

import pytest
from sqlalchemy import select

from .helpers import API, DRAFT, GIFTS, PUBLIC, error, picture, publish, upload


def test_health_and_templates(client):
    for name in ("live", "ready"):
        assert client.get(API + "/health/" + name).json() == {"ok": True}
    data = client.get(API + "/templates").json()
    assert {t["id"] for t in data["themes"]} == {"pine", "snow"}
    assert data["limit"] == 3 and data["price_minor"] == 0


def test_session_and_listing(client, other):
    assert client.get(GIFTS).json() == []
    res = client.post(GIFTS)
    cookies = res.headers["set-cookie"].lower()
    assert "creator=" in cookies and "httponly" in cookies and "samesite=lax" in cookies
    g = res.json()
    assert (g["status"], g["revision"], g["slug"]) == ("draft", 1, "")
    path = GIFTS + "/" + g["id"]
    error(other.get(path), 401)
    assert other.get(GIFTS).json() == []
    assert client.get(GIFTS).json() == [g]
    assert client.get(path).json() == g
    assert client.delete(path).status_code == 200
    assert client.get(GIFTS).json() == []


def test_origin(client):
    del client.headers["origin"]
    error(client.post(GIFTS), 403)
    error(client.post(GIFTS, headers={"origin": "https://example.org"}), 403)
    assert client.get(GIFTS).json() == []


def test_owner_isolation(client, other, gift):
    aid = upload(client, gift)
    second = GIFTS + "/" + other.post(GIFTS).json()["id"]
    for response in (
        other.get(gift),
        other.patch(gift, json=DRAFT),
        other.post(gift + "/assets", files=picture()),
        other.get(gift + "/assets/" + aid),
        other.delete(gift + "/assets/" + aid + "?revision=1"),
        other.post(gift + "/publish", json={"revision": 1}),
        other.post(gift + "/revoke"),
        other.delete(gift),
    ):
        error(response, 404)
    error(other.patch(second, json={**DRAFT, "asset_ids": [aid]}), 422)
    assert client.get(gift).json()["revision"] == 1


@pytest.mark.parametrize(
    "bad",
    [
        {"recipient": "鹿" * 31},
        {"sender": "鹿" * 31},
        {"message": "鹿" * 501},
        {"template_id": "missing"},
        {"asset_ids": ["a"] * 4},
        {"revision": "x"},
    ],
)
def test_invalid_draft(client, gift, bad):
    error(client.patch(gift, json={**DRAFT, **bad}), 422)
    assert client.get(gift).json()["revision"] == 1


def test_max_lengths_and_optimistic_lock(client, gift):
    data = {**DRAFT, "recipient": "鹿" * 30, "sender": "人" * 30, "message": "心" * 500}
    assert client.patch(gift, json=data).json()["revision"] == 2
    error(client.patch(gift, json=DRAFT), 409)
    error(client.post(gift + "/publish", json={"revision": 1}), 409)
    assert client.get(gift).json()["message"] == data["message"]


@pytest.mark.parametrize("field", ["recipient", "message"])
def test_incomplete_draft_cannot_publish(client, gift, field):
    assert client.patch(gift, json={**DRAFT, field: "  "}).status_code == 200
    error(client.post(gift + "/publish", json={"revision": 2}), 422)
    assert client.get(gift).json()["revision"] == 2


@pytest.mark.parametrize("code", ["123", "1234567890123", "abcd"])
def test_invalid_passcode(client, gift, code):
    client.patch(gift, json=DRAFT)
    error(client.post(gift + "/publish", json={"revision": 2, "passcode": code}), 422)


def test_public_snapshot_and_republish(client, other, gift):
    url = publish(client, gift)
    res = other.get(url)
    assert res.headers["referrer-policy"] == "no-referrer"
    assert "no-store" in res.headers["cache-control"]
    assert res.json() == {
        **{k: v for k, v in DRAFT.items() if k != "revision"},
        "asset_ids": [],
    }
    error(client.post(gift + "/publish", json={"revision": 2}), 409)
    assert (
        client.patch(gift, json={**DRAFT, "revision": 3, "message": "新版"}).status_code
        == 200
    )
    assert other.get(url).json()["message"] == DRAFT["message"]
    assert client.post(gift + "/publish", json={"revision": 4}).status_code == 200
    assert other.get(url).json()["message"] == "新版"
    revoked = client.post(gift + "/revoke").json()
    error(other.get(url), 404)
    republished = client.post(
        gift + "/publish", json={"revision": revoked["revision"]}
    ).json()
    new = PUBLIC + republished["slug"]
    assert new != url and other.get(new).status_code == 200
    error(other.get(url), 404)
    assert client.delete(gift).status_code == 200
    error(other.get(new), 404)


def test_access_windows(client, other, gift, monkeypatch):
    from app.core import security

    clock = SimpleNamespace(time=lambda: 1800000000)
    monkeypatch.setattr(security, "time", clock)
    url = publish(client, gift, "123456789012")
    error(other.post(url + "/unlock", json={"passcode": "4444"}), 403)
    assert (
        other.post(url + "/unlock", json={"passcode": "123456789012"}).status_code
        == 200
    )
    assert other.get(url).status_code == 200
    error(client.get(url), 403)
    clock.time = lambda: 1800001801
    error(other.get(url), 403)


def test_rate_limit_and_reset(client, gift, monkeypatch):
    from app.core import security

    clock = SimpleNamespace(time=lambda: 1800000000)
    monkeypatch.setattr(security, "time", clock)
    url = publish(client, gift)
    for _ in range(5):
        assert (
            client.post(
                API + "/reports", json={"slug": url.split("/")[-1], "reason": "测试"}
            ).status_code
            == 200
        )
    payload = {"slug": url.split("/")[-1], "reason": "测试"}
    error(client.post(API + "/reports", json=payload), 429)
    clock.time = lambda: 1800000060
    assert client.post(API + "/reports", json=payload).status_code == 200


def test_expiry(client, other, gift, monkeypatch):
    from app.core.utils import now
    from app.repositories import gifts

    url = publish(client, gift)
    later = now() + timedelta(days=31)
    monkeypatch.setattr(gifts, "now", lambda: later)
    error(other.get(url), 404)
    error(client.get(gift), 404)
    assert client.get(GIFTS).json() == []


def test_events_and_reports(client, gift):
    from app.db.session import Session
    from app.models.entities import Event, Report

    slug = publish(client, gift).split("/")[-1]
    for endpoint, body in [
        ("/events", {"kind": "share_copy"}),
        ("/reports", {"reason": "测试举报"}),
    ]:
        error(client.post(API + endpoint, json={**body, "slug": "missing"}), 404)
        assert client.post(API + endpoint, json={**body, "slug": slug}).json() == {
            "ok": True
        }
    error(client.post(API + "/events", json={"kind": "gift_published"}), 422)
    for reason in ("", "a" * 501):
        error(client.post(API + "/reports", json={"slug": slug, "reason": reason}), 422)

    async def check():
        gid = gift.split("/")[-1]
        async with Session() as db:
            report = await db.scalar(select(Report).where(Report.gift == gid))
            assert report.status == "pending" and report.reason == "测试举报"
            events = (await db.scalars(select(Event).where(Event.gift == gid))).all()
            assert sorted(e.kind for e in events) == [
                "create_start",
                "draft_saved",
                "gift_published",
                "share_copy",
            ]
            assert all(e.visitor != client.cookies["visitor"] for e in events)

    asyncio.run(check())
