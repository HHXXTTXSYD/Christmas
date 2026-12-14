from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import session

DB = Annotated[AsyncSession, Depends(session, scope="function")]
