import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import (
    APIRouter,
    FastAPI,
    HTTPException,
    Request,
)
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy.orm.exc import StaleDataError

from app.api.v1 import gifts, system
from app.core.config import cfg
from app.core.security import cookie, limit
from app.core.startup import log_docs
from app.core.utils import token
from app.services.cleanup import cleanup


async def worker():
    while True:
        try:
            await cleanup()
        except Exception:
            logging.getLogger(__name__).error("cleanup failed")
        await asyncio.sleep(3600)


@asynccontextmanager
async def lifespan(app):
    if not cfg.production:
        log_docs(app)
    task = asyncio.create_task(worker())
    yield
    task.cancel()


app = FastAPI(lifespan=lifespan)
if not cfg.production:
    app.description = (
        f"[打开 GiftMoment 首页]({cfg.origin}/) · "
        f"[拆开示例礼物]({cfg.origin}/demo) · "
        f"[免费制作]({cfg.origin}/create)"
    )

    @app.get("/", include_in_schema=False)
    async def frontend():
        return RedirectResponse(cfg.origin + "/", status_code=302)


api = APIRouter(prefix="/api/v1")


def error(status, msg):
    return JSONResponse(
        {
            "error": {
                "code": {
                    409: "CONFLICT",
                    422: "VALIDATION_ERROR",
                    403: "FORBIDDEN",
                    404: "NOT_FOUND",
                }.get(status, str(status)),
                "message": msg,
                "details": [],
                "request_id": token(),
            }
        },
        status,
    )


@app.exception_handler(HTTPException)
async def fail(r, e):
    return error(e.status_code, e.detail)


@app.exception_handler(RequestValidationError)
async def invalid(r, e):
    return error(422, "请检查输入格式和长度")


@app.middleware("http")
async def guard(r: Request, call_next):
    try:
        ip = (
            r.headers.get("x-real-ip", "")
            if cfg.production
            else (r.client.host if r.client else "local")
        )
        write = r.method not in ("GET", "HEAD")
        limit((ip, write), 90 if write else 360)
        if write and not cfg.accepts_origin(r.headers.get("origin")):
            message = (
                "请从本站提交"
                if cfg.production
                else f"请从 {cfg.origin}/ 打开网站后重试"
            )
            raise HTTPException(403, message)
        if int(r.headers.get("content-length", 0)) > 11 * 1024**2:
            raise HTTPException(413, "文件太大")
        r.state.visitor = r.cookies.get("visitor") or token()
        res = await call_next(r)
        if "visitor" not in r.cookies:
            cookie(res, "visitor", r.state.visitor, 86400)
    except StaleDataError:
        res = error(409, "版本冲突，请刷新")
    except HTTPException as e:
        res = error(e.status_code, e.detail)
    except Exception as e:
        logging.getLogger(__name__).error("request failed %s", type(e).__name__)
        res = error(500, "服务暂不可用")
    res.headers["Cache-Control"] = "private, no-store"
    res.headers["Referrer-Policy"] = "no-referrer"
    return res


api.include_router(system.api)
api.include_router(gifts.api)
app.include_router(api)
