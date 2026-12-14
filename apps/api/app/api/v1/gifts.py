from fastapi import APIRouter, Request, Response, UploadFile

from app.api.dependencies import DB
from app.schemas.gifts import Action, Code, Complaint, Draft, Publish, TemplateId
from app.services import gifts

api = APIRouter()


@api.post("/gifts")
async def create(db: DB, r: Request, res: Response, template_id: TemplateId = "pine"):
    return await gifts.create(db, r, res, template_id)


@api.get("/gifts")
async def listing(db: DB, r: Request):
    return await gifts.listing(db, r)


@api.get("/gifts/{id}")
async def get(id: str, db: DB, r: Request):
    return await gifts.get(id, db, r)


@api.patch("/gifts/{id}")
async def patch(id: str, d: Draft, db: DB, r: Request):
    return await gifts.patch(id, d, db, r)


@api.post("/gifts/{id}/assets")
async def upload(id: str, file: UploadFile, db: DB, r: Request):
    return await gifts.add_asset(id, file, db, r)


@api.delete("/gifts/{id}/assets/{aid}")
async def detach(id: str, aid: str, revision: int, db: DB, r: Request):
    return await gifts.detach(id, aid, revision, db, r)


@api.get("/gifts/{id}/assets/{aid}")
async def private(id: str, aid: str, r: Request, db: DB, small: bool = False):
    return await gifts.private(id, aid, r, db, small)


@api.post("/gifts/{id}/publish")
async def publish(id: str, d: Publish, r: Request, db: DB):
    return await gifts.publish_gift(id, d, r, db)


@api.post("/gifts/{id}/revoke")
async def revoke(id: str, r: Request, db: DB):
    return await gifts.revoke(id, r, db)


@api.delete("/gifts/{id}")
async def delete(id: str, r: Request, db: DB):
    return await gifts.delete_gift(id, r, db)


@api.get("/public/gifts/{slug}")
async def public(slug: str, r: Request, db: DB):
    return await gifts.public(slug, r, db)


@api.get("/public/gifts/{slug}/assets/{aid}")
async def shared(slug: str, aid: str, r: Request, db: DB, small: bool = False):
    return await gifts.shared(slug, aid, r, db, small)


@api.post("/public/gifts/{slug}/unlock")
async def unlock(slug: str, d: Code, r: Request, res: Response, db: DB):
    return await gifts.unlock_gift(slug, d, r, res, db)


@api.post("/events")
async def events(d: Action, r: Request, db: DB):
    return await gifts.events(d, r, db)


@api.post("/reports")
async def report(d: Complaint, r: Request, db: DB):
    return await gifts.report(d, r, db)
