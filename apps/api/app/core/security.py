import hashlib
import secrets
import time
from collections import defaultdict

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import HTTPException
from starlette.concurrency import run_in_threadpool as run

from app.core.config import cfg

ph = PasswordHasher()
limits: dict = defaultdict(int)


def limit(key, n):
    minute = int(time.time() / 60)
    if len(limits) > 10000:
        for k in list(limits):
            if k[0] != minute:
                del limits[k]
    limits[minute, key] += 1
    if limits[minute, key] > n:
        raise HTTPException(429, "操作太频繁，请稍后重试")


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def cookie(response, key, value, ttl):
    response.set_cookie(
        key, value, max_age=ttl, httponly=True, samesite="lax", secure=cfg.production
    )


def access(r, g):
    if not g.password:
        return
    val = r.cookies.get("open_" + g.slug, "")
    t, _, sig = val.partition(".")
    if (
        not t.isdecimal()
        or len(t) > 12
        or int(t) < time.time()
        or not secrets.compare_digest(
            sig.encode(), digest(g.password + g.slug + t).encode()
        )
    ):
        raise HTTPException(403, "请输入礼物口令")


async def unlock(g, code, res):
    try:
        if g.password:
            await run(ph.verify, g.password, code)
    except VerificationError:
        raise HTTPException(403, "口令不正确")
    t = str(int(time.time()) + 1800)
    if g.password:
        cookie(res, "open_" + g.slug, t + "." + digest(g.password + g.slug + t), 1800)
