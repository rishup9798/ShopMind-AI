import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.inventory import Inventory
from app.services.events import audit

router = APIRouter()


class InventoryUpdate(BaseModel):
    quantity: Optional[int] = Field(None, ge=0, le=1_000_000)
    reorder_point: Optional[int] = Field(None, ge=0, le=1_000_000)
    reorder_quantity: Optional[int] = Field(None, ge=1, le=1_000_000)


class StockReceipt(BaseModel):
    quantity: int = Field(ge=1, le=1_000_000)


def _row(inv: Inventory) -> dict:
    return {
        "id": str(inv.id),
        "product_id": str(inv.product_id),
        "product_name": inv.product.name if inv.product else None,
        "sku": inv.product.sku if inv.product else None,
        "quantity": inv.quantity,
        "reserved_quantity": inv.reserved_quantity,
        "available_quantity": inv.available_quantity,
        "incoming_quantity": inv.incoming_quantity,
        "reorder_point": inv.reorder_point,
        "reorder_quantity": inv.reorder_quantity,
        "is_low_stock": inv.is_low_stock,
        "last_restocked_at": inv.last_restocked_at,
    }


async def _get(db: AsyncSession, product_id: uuid.UUID) -> Inventory:
    inv = (await db.execute(
        select(Inventory).options(selectinload(Inventory.product))
        .where(Inventory.product_id == product_id).with_for_update()
    )).scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory not found")
    return inv


@router.get("", response_model=List[dict])
async def list_inventory(low_stock_only: bool = False, admin=Depends(require_admin),
                         db: AsyncSession = Depends(get_db)):
    items = (await db.execute(select(Inventory).options(selectinload(Inventory.product)))).scalars().all()
    rows = [_row(i) for i in items
            if i.product and i.product.is_active and (i.is_low_stock or not low_stock_only)]
    return sorted(rows, key=lambda r: r["available_quantity"] - r["reorder_point"])


@router.put("/{product_id}", response_model=dict)
async def update_inventory(product_id: uuid.UUID, payload: InventoryUpdate, admin=Depends(require_admin),
                           db: AsyncSession = Depends(get_db)):
    inv = await _get(db, product_id)
    changes = payload.model_dump(exclude_none=True)
    if changes.get("quantity", inv.quantity) < inv.reserved_quantity:
        raise HTTPException(status_code=400,
                            detail=f"{inv.reserved_quantity} units are reserved for open orders")
    old = {k: getattr(inv, k) for k in changes}
    for key, value in changes.items():
        setattr(inv, key, value)
    audit(db, admin.id, "update_inventory", "product", product_id, old, changes)
    await db.commit()
    return _row(inv)


@router.post("/{product_id}/receive", response_model=dict)
async def receive_stock(product_id: uuid.UUID, payload: StockReceipt, admin=Depends(require_admin),
                        db: AsyncSession = Depends(get_db)):
    inv = await _get(db, product_id)
    old = {"quantity": inv.quantity, "incoming_quantity": inv.incoming_quantity}
    inv.quantity += payload.quantity
    inv.incoming_quantity = max(0, inv.incoming_quantity - payload.quantity)
    inv.last_restocked_at = datetime.now(timezone.utc)
    audit(db, admin.id, "receive_stock", "product", product_id, old,
          {"quantity": inv.quantity, "incoming_quantity": inv.incoming_quantity})
    await db.commit()
    return _row(inv)
