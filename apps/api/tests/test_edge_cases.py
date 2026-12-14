from .helpers import API, DRAFT, picture, publish


def test_partial_edit_preserves_recipient(client, gift):
    assert client.patch(gift, json=DRAFT).status_code == 200
    res = client.patch(gift, json={"revision": 2, "message": "新祝福"})
    assert res.status_code == 200
    assert res.json()["recipient"] == DRAFT["recipient"]


def test_noop_detach_preserves_revision(client, gift):
    assert client.delete(gift + "/assets/missing?revision=1").status_code == 404
    assert client.get(gift).json()["revision"] == 1


def test_report_requires_meaningful_reason(client, gift):
    slug = publish(client, gift).split("/")[-1]
    res = client.post(API + "/reports", json={"slug": slug, "reason": "   "})
    assert res.status_code == 422


def test_thumbnail_failure_leaves_no_orphan(client, gift, monkeypatch, tmp_path):
    from app.integrations import media

    save = media.save

    def fail_small(key, data):
        if key.endswith("-s"):
            raise OSError("temporary storage failure")
        save(key, data)

    monkeypatch.setattr(media, "save", fail_small)
    assert client.post(gift + "/assets", files=picture()).status_code == 500
    assert not any(tmp_path.iterdir())


def test_template_and_patch(client):
    from .helpers import GIFTS, upload

    assert client.post(GIFTS + "?template_id=other").status_code == 422
    new = client.post(GIFTS + "?template_id=snow").json()
    path = GIFTS + "/" + new["id"]
    aid = upload(client, path)
    client.patch(path, json={"revision": 1, "sender": "昵称", "asset_ids": [aid]})
    data = client.patch(path, json={"revision": 2, "sender": ""}).json()
    assert (
        data["sender"] == ""
        and data["asset_ids"] == [aid]
        and data["template_id"] == "snow"
    )
    assert (
        client.patch(path, json={"revision": 3, "asset_ids": []}).json()["asset_ids"]
        == []
    )


def test_commit_failure_cleans_both_files(client, gift, monkeypatch, tmp_path):
    from app.services import gifts

    def fail(*args):
        assert len(list(tmp_path.iterdir())) == 2
        raise RuntimeError("abort after both writes")

    monkeypatch.setattr(gifts, "event", fail)
    assert client.post(gift + "/assets", files=picture()).status_code == 500
    assert not list(tmp_path.iterdir())
