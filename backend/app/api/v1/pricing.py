import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.pricing import PricingRecommendation
from app.models.user import User
from app.schemas.pricing import PricingRecommendationResponse

router = APIRouter()


def _respond(rec: PricingRecommendation) -> PricingRecommendationResponse:
    data = PricingRecommendationResponse.model_validate(rec)
    data.product_name = rec.product.name if rec.product else None
    return data


@router.get("", response_model=List[PricingRecommendationResponse])
async def list_pricing_recommendations(
    product_id: Optional[uuid.UUID] = None,
    status_filter: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    query = select(PricingRecommendation).options(selectinload(PricingRecommendation.product))
    if product_id:
        query = query.where(PricingRecommendation.product_id == product_id)
    if status_filter:
        query = query.where(PricingRecommendation.status == status_filter)
    rows = (await db.execute(query.order_by(desc(PricingRecommendation.created_at)))).scalars().all()
    return [_respond(r) for r in rows]


@router.get("/{id}", response_model=PricingRecommendationResponse)
async def get_pricing_recommendation(id: uuid.UUID, db: AsyncSession = Depends(get_db),
                                     admin: User = Depends(require_admin)):
    rec = await db.get(PricingRecommendation, id, options=[selectinload(PricingRecommendation.product)])
    if not rec:
        raise HTTPException(status_code=404, detail="Pricing recommendation not found")
    return _respond(rec)
