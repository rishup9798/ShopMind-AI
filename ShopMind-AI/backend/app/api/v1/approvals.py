import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.approval import ApprovalRequest
from app.models.user import User
from app.schemas.approval import ApprovalAction, ApprovalEdit, ApprovalRequestResponse
from app.services import approvals as service
from app.services.events import audit

router = APIRouter()


async def _get(db: AsyncSession, id: uuid.UUID) -> ApprovalRequest:
    req = await db.get(ApprovalRequest, id)
    if not req:
        raise HTTPException(status_code=404, detail="Approval request not found")
    return req


async def _claim(db: AsyncSession, req: ApprovalRequest, new_status: str, allowed: tuple) -> None:
    """Move to a new state only if nobody else got there first."""
    result = await db.execute(
        update(ApprovalRequest)
        .where(ApprovalRequest.id == req.id, ApprovalRequest.status.in_(allowed))
        .values(status=new_status)
    )
    if result.rowcount != 1:
        raise HTTPException(status_code=400, detail=f"Request is already {req.status}")
    req.status = new_status


@router.get("", response_model=List[ApprovalRequestResponse])
async def list_approvals(status_filter: Optional[str] = None, type_filter: Optional[str] = None,
                         db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    query = select(ApprovalRequest)
    if status_filter:
        query = query.where(ApprovalRequest.status == status_filter)
    if type_filter:
        query = query.where(ApprovalRequest.request_type == type_filter)
    return (await db.execute(query.order_by(desc(ApprovalRequest.created_at)))).scalars().all()


@router.get("/{id}", response_model=ApprovalRequestResponse)
async def get_approval(id: uuid.UUID, db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return await _get(db, id)


@router.put("/{id}", response_model=ApprovalRequestResponse)
async def edit_approval(id: uuid.UUID, payload: ApprovalEdit, db: AsyncSession = Depends(get_db),
                        admin: User = Depends(require_admin)):
    req = await _get(db, id)
    if req.status not in service.OPEN_STATES:
        raise HTTPException(status_code=400, detail=f"Request is already {req.status}")
    old = dict(req.proposed_data or {})
    req.proposed_data = service.validate_edit(req.request_type, old, dict(payload.proposed_data))
    req.status = "pending"
    audit(db, admin.id, f"edit_{req.request_type}", "approval_request", req.id, old, req.proposed_data)
    await db.commit()
    await db.refresh(req)
    return req


async def _decide(db, id, admin, notes, new_status, allowed) -> ApprovalRequest:
    req = await _get(db, id)
    await _claim(db, req, new_status, allowed)
    req.reviewed_by = admin.id
    if notes:
        req.reviewer_notes = notes
    if new_status == "approved":
        await service.apply(db, req, admin)
    else:
        await service.release(db, req, new_status)
        audit(db, admin.id, f"{new_status}_{req.request_type}", "approval_request", req.id,
              None, {"status": new_status, "notes": notes})
    await db.commit()
    await db.refresh(req)
    return req


@router.post("/{id}/approve", response_model=ApprovalRequestResponse)
async def approve_request(id: uuid.UUID, action: Optional[ApprovalAction] = None,
                          db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return await _decide(db, id, admin, action.notes if action else None, "approved", ("pending",))


@router.post("/{id}/reject", response_model=ApprovalRequestResponse)
async def reject_request(id: uuid.UUID, action: Optional[ApprovalAction] = None,
                         db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return await _decide(db, id, admin, action.notes if action else None, "rejected", service.OPEN_STATES)


@router.post("/{id}/request-changes", response_model=ApprovalRequestResponse)
async def request_changes(id: uuid.UUID, action: ApprovalAction, db: AsyncSession = Depends(get_db),
                          admin: User = Depends(require_admin)):
    if not (action.notes or "").strip():
        raise HTTPException(status_code=422, detail="Say what should change")
    return await _decide(db, id, admin, action.notes, "changes_requested", ("pending",))
