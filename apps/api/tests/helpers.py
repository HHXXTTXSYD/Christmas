from io import BytesIO

from PIL import Image

API = "/api/v1"
GIFTS = API + "/gifts"
PUBLIC = API + "/public/gifts/"
DRAFT = {
    "recipient": "小鹿",
    "sender": "朋友",
    "message": "祝你快乐",
    "template_id": "snow",
    "revision": 1,
}


def error(res, status):
    assert res.status_code == status, res.text[:200]
    obj = res.json()["error"]
    assert obj["code"] and obj["message"] and obj["request_id"]
    assert obj["details"] == []
    assert "no-store" in res.headers["cache-control"]


def picture(fmt="PNG", size=(80, 40)):
    data = BytesIO()
    im = Image.new("RGB", size, "green")
    exif = Image.Exif()
    exif[270] = "test metadata"
    im.save(data, fmt, exif=exif)
    return {"file": ("image." + fmt.lower(), data.getvalue(), "image/" + fmt.lower())}


def upload(client, path, **kwargs):
    res = client.post(path + "/assets", files=picture(**kwargs))
    assert res.status_code == 200, res.text
    assert res.json()["url"] == path + "/assets/" + res.json()["asset_id"]
    return res.json()["asset_id"]


def publish(client, gift, code="", ids=None):
    data = {**DRAFT, "asset_ids": ids or []}
    assert client.patch(gift, json=data).status_code == 200
    res = client.post(gift + "/publish", json={"revision": 2, "passcode": code})
    assert res.status_code == 200, res.text
    assert res.json()["status"] == "published" and res.json()["revision"] == 3
    return PUBLIC + res.json()["slug"]
