from datetime import datetime

from sqlalchemy import JSON, CheckConstraint, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.core.utils import now, token
from app.db.base import Base


class Creator(Base):
    __tablename__ = "creators"
    id: Mapped[str] = mapped_column(primary_key=True)
    expires: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Gift(Base):
    __tablename__ = "gifts"
    __table_args__ = (
        CheckConstraint("status in ('draft','published','revoked','deleted')"),
    )
    id: Mapped[str] = mapped_column(primary_key=True, default=token)
    owner: Mapped[str] = mapped_column(ForeignKey("creators.id"), index=True)
    revision: Mapped[int] = mapped_column(default=1)
    slug: Mapped[str] = mapped_column(unique=True, default=token)
    status: Mapped[str] = mapped_column(default="draft")
    draft: Mapped[dict] = mapped_column(JSON)
    snapshot: Mapped[dict | None] = mapped_column(JSON)
    password: Mapped[str | None]
    expires: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    __mapper_args__ = {"version_id_col": revision}


class Asset(Base):
    __tablename__ = "assets"
    id: Mapped[str] = mapped_column(primary_key=True, default=token)
    gift: Mapped[str] = mapped_column(ForeignKey("gifts.id"), index=True)
    size: Mapped[int]
    created: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Event(Base):
    __tablename__ = "events"
    id: Mapped[str] = mapped_column(primary_key=True, default=token)
    kind: Mapped[str]
    visitor: Mapped[str]
    gift: Mapped[str | None]
    created: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=now, index=True
    )


class Report(Base):
    __tablename__ = "reports"
    id: Mapped[str] = mapped_column(primary_key=True, default=token)
    gift: Mapped[str] = mapped_column(ForeignKey("gifts.id"))
    reason: Mapped[str]
    status: Mapped[str] = mapped_column(default="pending")
    created: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
