import pytest


def test_development_entry(client):
    home = "http://localhost:13137"
    redirect = client.get("/", follow_redirects=False)
    assert redirect.status_code == 302
    assert redirect.headers["location"] == home + "/"
    docs = client.get("/openapi.json").json()["info"]["description"]
    assert home + "/demo" in docs and home + "/create" in docs


@pytest.mark.parametrize("host", ["localhost", "127.0.0.1"])
def test_local_frontend(client, host):
    client.headers["origin"] = f"http://{host}:13137"
    assert (
        client.post("/api/v1/events", json={"kind": "landing_view"}).status_code == 200
    )
    assert client.post("/api/v1/gifts").status_code == 200


def test_origin_boundaries(client, monkeypatch):
    from app.core.config import cfg

    for value in [
        "http://localhost:3000",
        "http://127.0.0.1:18317",
        "http://localhost.example.org:13137",
        "null",
    ]:
        assert (
            client.post("/api/v1/gifts", headers={"origin": value}).status_code == 403
        )
    monkeypatch.setattr(cfg, "production", True)
    assert not cfg.accepts_origin("http://127.0.0.1:13137")
    assert cfg.accepts_origin(cfg.origin)
