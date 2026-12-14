from urllib.parse import urlsplit

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite+aiosqlite:///giftmoment.db"
    origin: str = "http://localhost:13137"
    production: bool = False
    bucket: str = ""
    s3_endpoint: str = ""
    payment_mode: str = "off"
    contact: str = ""
    storage_mb: int = 1024

    def accepts_origin(self, origin: str | None) -> bool:
        if origin == self.origin:
            return True
        if self.production or not origin:
            return False
        # Only the configured local frontend may use its loopback alias.
        site = urlsplit(self.origin)
        alias = {"localhost": "127.0.0.1", "127.0.0.1": "localhost"}.get(
            site.hostname or ""
        )
        if not alias:
            return False
        port = f":{site.port}" if site.port else ""
        return origin == f"{site.scheme}://{alias}{port}"


cfg = Settings()
if (
    cfg.payment_mode != "off"
    or cfg.production
    and not (
        cfg.origin.startswith("https://")
        and cfg.bucket
        and cfg.contact
        and cfg.database_url.startswith("postgresql+asyncpg://")
    )
):
    raise RuntimeError("Check production settings")
