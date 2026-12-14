from io import BytesIO

from PIL import Image


def test_lifecycle(client, other):
    c = client
    base = "/api/v1"
    gifts = base + "/gifts"
    assert c.post(gifts, headers={"origin": "https://example.org"}).status_code == 403
    g = c.post(gifts).json()
    path = gifts + "/" + g["id"]
    other.post(gifts)
    assert other.get(path).status_code == 404
    assert c.post(path + "/publish", json={"revision": 1}).status_code == 422
    assert (
        c.post(
            path + "/assets", files={"file": ("fake.png", b"bad", "image/png")}
        ).status_code
        == 422
    )
    buf = BytesIO()
    Image.new("RGB", (600, 300), "red").save(buf, "PNG")
    aid = c.post(
        path + "/assets",
        files={"file": ("test.png", buf.getvalue(), "image/png")},
    ).json()["asset_id"]
    assert other.get(path + "/assets/" + aid).status_code == 404
    data = dict(revision=1, recipient="小鹿", message="<test>", asset_ids=[aid])
    assert c.patch(path, json={**data, "asset_ids": ["abc"]}).status_code == 422
    assert c.patch(path, json=data).status_code == 200
    assert c.patch(path, json=data).status_code == 409
    v = c.post(path + "/publish", json={"revision": 2, "passcode": "1234"}).json()
    assert "slug" in v, v
    url = base + "/public/gifts/" + v["slug"]
    assert other.get(url).status_code == 403
    image = url + "/assets/" + aid
    assert other.get(image).status_code == 403
    assert other.post(url + "/unlock", json={"passcode": "1234"}).status_code == 200
    assert (
        c.patch(
            path,
            json={**data, "revision": 3, "message": "changed", "asset_ids": []},
        ).status_code
        == 200
    )
    assert other.get(url).json()["message"] == "<test>"
    assert Image.open(BytesIO(other.get(image + "?small=true").content)).size == (
        400,
        200,
    )
    assert c.post(path + "/revoke").status_code == 200
    assert other.get(image).status_code == 404
    assert c.delete(path).status_code == 200
    assert c.get(path).status_code == 404
