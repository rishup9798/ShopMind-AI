from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.audit import AuditLog
from app.models.user import User

router = APIRouter()


@router.get("")
async def list_audit_logs(entity_type: Optional[str] = None, entity_id: Optional[str] = None,
                          limit: int = Query(100, ge=1, le=500), db: AsyncSession = Depends(get_db),
                          admin: User = Depends(require_admin)):
    query = select(AuditLog, User.email).join(User, User.id == AuditLog.user_id, isouter=True)
    if entity_type:
        query = query.where(AuditLog.entity_type == entity_type)
    if entity_id:
        query = query.where(AuditLog.entity_id == entity_id)
    rows = (await db.execute(query.order_by(desc(AuditLog.created_at)).limit(limit))).all()
    return [{
        "id": str(log.id), "action": log.action, "entity_type": log.entity_type, "entity_id": log.entity_id,
        "user_email": email, "old_value": log.old_value, "new_value": log.new_value,
        "created_at": log.created_at,
    } for log, email in rows]
