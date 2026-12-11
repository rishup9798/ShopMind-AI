import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.competitor import Competitor, CompetitorProduct
from app.models.product import Product
from app.models.user import User
from app.schemas.competitor import (
    CompetitorCreate, CompetitorProductCreate, CompetitorProductResponse, CompetitorResponse,
)
from app.services.events import audit

router = APIRouter()


def _entry(row: CompetitorProduct) -> CompetitorProductResponse:
    data = CompetitorProductResponse.model_validate(row)
    data.competitor_name = row.competitor.name if row.competitor else None
    data.our_product_name = row.our_product.name if row.our_product else None
    data.our_price = row.our_product.price if row.our_product else None
    return data


@router.get("", response_model=List[CompetitorResponse])
async def list_competitors(db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return (await db.execute(select(Competitor).order_by(desc(Competitor.created_at)))).scalars().all()


@router.post("", response_model=CompetitorResponse, status_code=status.HTTP_201_CREATED)
async def create_competitor(payload: CompetitorCreate, db: AsyncSession = Depends(get_db),
                            admin: User = Depends(require_admin)):
    competitor = Competitor(**payload.model_dump())
    db.add(competitor)
    await db.commit()
    await db.refresh(competitor)
    return competitor


@router.get("/products", response_model=List[CompetitorProductResponse])
async def list_competitor_products(
    competitor_id: Optional[uuid.UUID] = None,
    our_product_id: Optional[uuid.UUID] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    query = select(CompetitorProduct).options(
        selectinload(CompetitorProduct.competitor), selectinload(CompetitorProduct.our_product))
    if competitor_id:
        query = query.where(CompetitorProduct.competitor_id == competitor_id)
    if our_product_id:
        query = query.where(CompetitorProduct.our_product_id == our_product_id)
    result = await db.execute(query.order_by(desc(CompetitorProduct.created_at)))
    return [_entry(r) for r in result.scalars().all()]


@router.post("/products", response_model=CompetitorProductResponse, status_code=status.HTTP_201_CREATED)
async def add_competitor_product(payload: CompetitorProductCreate, db: AsyncSession = Depends(get_db),
                                 admin: User = Depends(require_admin)):
    competitor = await db.get(Competitor, payload.competitor_id)
    product = await db.get(Product, payload.our_product_id)
    if not competitor or not product:
        raise HTTPException(status_code=400, detail="Competitor or product not found")
    data = payload.model_dump(exclude={"observed_at"})
    row = CompetitorProduct(**data, last_updated=payload.observed_at or datetime.now(timezone.utc))
    db.add(row)
    await db.flush()
    audit(db, admin.id, "add_competitor_price", "product", product.id, None,
          {"competitor": competitor.name, "price": float(payload.price), "source": payload.data_source})
    await db.commit()
    await db.refresh(row, ["competitor", "our_product"])
    return _entry(row)


@router.delete("/products/{id}", status_code=204)
async def delete_competitor_product(id: uuid.UUID, db: AsyncSession = Depends(get_db),
                                    admin: User = Depends(require_admin)):
    row = await db.get(CompetitorProduct, id)
    if not row:
        raise HTTPException(status_code=404, detail="Entry not found")
    audit(db, admin.id, "delete_competitor_price", "product", row.our_product_id, {"name": row.name})
    await db.delete(row)
    await db.commit()
