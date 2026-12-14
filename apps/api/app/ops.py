"""Run only from the operator shell with private database access."""

import argparse
import asyncio

from sqlalchemy import distinct, func, select

from app.core.utils import token
from app.db.session import Session
from app.models.entities import Event, Gift, Report
from app.services.cleanup import cleanup


async def execute(action, report_id):
    if action == "clean":
        await cleanup()
        return
    async with Session.begin() as db:
        if action == "stats":
            for row in await db.execute(
                select(
                    Event.kind, func.count(), func.count(distinct(Event.visitor))
                ).group_by(Event.kind)
            ):
                print(*row)
        elif action == "reports":
            for item in await db.scalars(
                select(Report).where(Report.status == "pending")
            ):
                print(item.id, item.created, repr(item.reason))
        else:
            report = await db.get(Report, report_id, with_for_update=True)
            if not report or report.status != "pending":
                raise SystemExit("No pending report")
            if action == "remove":
                gift = await db.get(Gift, report.gift, with_for_update=True)
                if gift:
                    gift.status = "deleted"
                    gift.slug = token()
                    gift.snapshot = gift.password = None
                    gift.draft = {}
            report.status = action


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "action", choices=["stats", "reports", "clean", "dismiss", "remove"]
    )
    parser.add_argument("report_id", nargs="?")
    args = parser.parse_args()
    asyncio.run(execute(args.action, args.report_id))
