import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.models.order import Order
from app.models.user import User
from app.schemas.order import (
    OrderCreate, OrderListResponse, OrderResponse, OrderStatusUpdate, PaymentRetry,
)
from app.services import orders as service

router = APIRouter()


def to_response(order: Order) -> OrderResponse:
    data = OrderResponse.model_validate(order)
    data.customer_name = order.user.full_name if order.user else None
    data.customer_email = order.user.email if order.user else None
    return data


async def owned_order(db: AsyncSession, order_id: uuid.UUID, user: User) -> Order:
    order = await service.load_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if user.role != "admin" and order.user_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return order


@router.post("", response_model=OrderResponse, status_code=201)
async def create_order(
    payload: OrderCreate,
    response: Response,
    idempotency_key: Optional[str] = Header(None, max_length=80),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    order, created = await service.create_order(db, current_user, payload, idempotency_key)
    if not created:
        response.status_code = 200
    return to_response(order)


@router.get("", response_model=OrderListResponse)
async def list_orders(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    user_id: Optional[uuid.UUID] = None,
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Order)
    if current_user.role != "admin":
        query = query.where(Order.user_id == current_user.id)
    elif user_id:
        query = query.where(Order.user_id == user_id)
    if status_filter:
        query = query.where(Order.status == status_filter)

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar()
    result = await db.execute(
        query.options(selectinload(Order.items), selectinload(Order.payment), selectinload(Order.user))
        .order_by(Order.created_at.desc()).offset(skip).limit(limit)
    )
    return OrderListResponse(items=[to_response(o) for o in result.scalars().all()],
                             total=total, skip=skip, limit=limit)


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(order_id: uuid.UUID, current_user: User = Depends(get_current_user),
                    db: AsyncSession = Depends(get_db)):
    return to_response(await owned_order(db, order_id, current_user))


@router.post("/{order_id}/pay", response_model=OrderResponse)
async def retry_payment(order_id: uuid.UUID, payload: PaymentRetry,
                        current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    order = await owned_order(db, order_id, current_user)
    return to_response(await service.retry_payment(db, order, payload.simulate_outcome))


@router.put("/{order_id}/cancel", response_model=OrderResponse)
async def cancel_order(order_id: uuid.UUID, current_user: User = Depends(get_current_user),
                       db: AsyncSession = Depends(get_db)):
    order = await owned_order(db, order_id, current_user)
    return to_response(await service.cancel_order(db, order, current_user))


@router.put("/{order_id}/status", response_model=OrderResponse)
async def update_status(order_id: uuid.UUID, payload: OrderStatusUpdate,
                        admin: User = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    order = await owned_order(db, order_id, admin)
    return to_response(await service.advance_order(db, order, payload.status, admin))
