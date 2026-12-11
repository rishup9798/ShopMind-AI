"""Audit trail and in-app notifications. Callers own the transaction."""
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit import AuditLog
from app.models.notification import Notification
from app.models.user import User


def audit(db: AsyncSession, user_id, action: str, entity_type: str, entity_id,
          old: Optional[dict] = None, new: Optional[dict] = None) -> None:
    db.add(AuditLog(action=action, entity_type=entity_type, entity_id=str(entity_id),
                    user_id=user_id, old_value=old, new_value=new))


def notify(db: AsyncSession, user_id, title: str, message: str, type_: str = "info",
           entity_type: Optional[str] = None, entity_id=None) -> None:
    db.add(Notification(user_id=user_id, title=title[:255], message=message[:1000], type=type_,
                        related_entity_type=entity_type,
                        related_entity_id=str(entity_id) if entity_id else None))


async def notify_admins(db: AsyncSession, title: str, message: str, type_: str = "info",
                        entity_type: Optional[str] = None, entity_id=None) -> None:
    ids = (await db.execute(select(User.id).where(User.role == "admin", User.is_active))).scalars().all()
    for user_id in ids:
        notify(db, user_id, title, message, type_, entity_type, entity_id)
