import secrets
from datetime import UTC, datetime


def now():
    return datetime.now(UTC)


def token():
    return secrets.token_urlsafe(24)
