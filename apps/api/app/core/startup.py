"""Development links for the Uvicorn CLI, including its reload worker."""

import logging
import os
import sys
from argparse import ArgumentParser
from pathlib import Path

from fastapi import FastAPI

from app.core.config import cfg


def cli_origin(args: list[str]) -> str | None:
    parser = ArgumentParser(add_help=False, allow_abbrev=False)
    parser.add_argument("--host", default=os.getenv("UVICORN_HOST", "127.0.0.1"))
    parser.add_argument("--port", default=os.getenv("UVICORN_PORT", "8000"))
    parser.add_argument("--ssl-certfile", default=os.getenv("UVICORN_SSL_CERTFILE"))
    parser.add_argument("--ssl-keyfile", default=os.getenv("UVICORN_SSL_KEYFILE"))
    parser.add_argument("--uds", default=os.getenv("UVICORN_UDS"))
    parser.add_argument("--fd", default=os.getenv("UVICORN_FD"))
    options, _ = parser.parse_known_args(args)
    if options.uds or options.fd or not int(options.port):
        return None
    host = {"0.0.0.0": "127.0.0.1", "::": "::1"}.get(options.host, options.host)
    if ":" in host:
        host = f"[{host}]"
    scheme = "https" if options.ssl_certfile or options.ssl_keyfile else "http"
    return f"{scheme}://{host}:{options.port}"


def log_docs(app: FastAPI) -> None:
    # ASGI lifespan does not receive the server's bind address.
    if Path(sys.argv[0]).stem.lower() not in {"uvicorn", "uvicorn-script"} and not (
        Path(sys.argv[0]).parent.name == "uvicorn"
    ):
        return
    origin = cli_origin(sys.argv[1:])
    if not origin or not app.openapi_url:
        return
    logger = logging.getLogger("uvicorn.error")
    logger.info("GiftMoment 首页: %s/", cfg.origin)
    logger.info("拆开示例礼物: %s/demo", cfg.origin)
    logger.info("免费制作: %s/create", cfg.origin)
    logger.info("GiftMoment API: %s", origin)
    for label, path in (
        ("Swagger UI", app.docs_url),
        ("ReDoc", app.redoc_url),
        ("OpenAPI JSON", app.openapi_url),
    ):
        if path:
            logger.info("%s: %s%s", label, origin, path)
