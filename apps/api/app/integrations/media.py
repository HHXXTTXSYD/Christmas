import logging
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException
from PIL import Image, ImageOps

from app.core.config import cfg

root = Path("private")
if cfg.bucket:
    import boto3

    store = boto3.client("s3", endpoint_url=cfg.s3_endpoint or None)
else:
    root.mkdir(exist_ok=True)


def save(key, data):
    if cfg.bucket:
        store.put_object(
            Bucket=cfg.bucket, Key=key, Body=data, ContentType="image/webp"
        )
    else:
        (root / key).write_bytes(data)


def read(key):
    if cfg.bucket:
        return store.get_object(Bucket=cfg.bucket, Key=key)["Body"].read()
    return (root / key).read_bytes()


def remove(key):
    if cfg.bucket:
        store.delete_object(Bucket=cfg.bucket, Key=key)
    else:
        (root / key).unlink(missing_ok=True)


def discard_pair(asset_id):
    for key in (asset_id, asset_id + "-s"):
        try:
            remove(key)
        except Exception:
            logging.getLogger(__name__).error(
                "Upload rollback cleanup failed for %s", key
            )


def encode(data, mime):
    try:
        with Image.open(BytesIO(data), formats=["JPEG", "PNG", "WEBP"]) as src:
            if src.width * src.height > 20000000 or src.get_format_mimetype() != mime:
                raise ValueError()
            im = ImageOps.exif_transpose(src).convert("RGB")
            im.info.clear()
            result = []
            for edge in (1600, 400):
                im.thumbnail((edge, edge))
                buf = BytesIO()
                im.save(buf, "WEBP", quality=85)
                result.append(buf.getvalue())
            return result
    except Exception:
        raise HTTPException(422, "请使用有效的 JPEG、PNG 或 WebP，最多 2000 万像素")
