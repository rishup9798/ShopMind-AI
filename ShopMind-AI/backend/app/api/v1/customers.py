from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
import uuid

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.user import User
from app.schemas.user import UserResponse

router = APIRouter()


@router.get("", response_model=dict)
async def list_customers(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    search: Optional[str] = None,
    admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    query = select(User).where(User.role == "customer")
    if search:
        search_term = f"%{search}%"
        from sqlalchemy import or_
        query = query.where(or_(
            User.full_name.ilike(search_term),
            User.email.ilike(search_term),
        ))

    count_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = count_result.scalar()

    result = await db.execute(query.order_by(User.created_at.desc()).offset(skip).limit(limit))
    users = result.scalars().all()
    return {
        "items": [UserResponse.model_validate(u).model_dump() for u in users],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.get("/{customer_id}", response_model=UserResponse)
async def get_customer(
    customer_id: uuid.UUID,
    admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == customer_id, User.role == "customer"))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Customer not found")
    return user
