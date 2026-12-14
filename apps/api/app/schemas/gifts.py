from typing import Literal

from pydantic import BaseModel, Field, field_validator

TemplateId = Literal["pine", "snow"]


class Content(BaseModel):
    recipient: str = Field("", max_length=30)
    sender: str = Field("", max_length=30)
    message: str = Field("", max_length=500)
    template_id: TemplateId = "pine"
    asset_ids: list[str] = Field(default_factory=list, max_length=3)


class Draft(Content):
    revision: int


class Publish(BaseModel):
    revision: int
    passcode: str = Field("", pattern="^([0-9]{4,12})?$")


class Code(BaseModel):
    passcode: str = Field(max_length=12)


class Complaint(BaseModel):
    slug: str = Field(max_length=64)
    reason: str = Field(min_length=1, max_length=500)

    @field_validator("reason", mode="before")
    @classmethod
    def trim_reason(cls, value):
        return value.strip() if isinstance(value, str) else value


class Action(BaseModel):
    kind: Literal[
        "landing_view",
        "demo_open",
        "preview_open",
        "share_copy",
        "gift_revealed",
        "premium_interest",
    ]
    slug: str = ""
