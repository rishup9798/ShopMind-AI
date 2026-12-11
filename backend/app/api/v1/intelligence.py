import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.agent import AgentExecution, AgentResult
from app.models.user import User
from app.services import intelligence

router = APIRouter()


class MarketingTriggerRequest(BaseModel):
    campaign_id: Optional[uuid.UUID] = None  # generate into an existing draft
    product_id: Optional[uuid.UUID] = None
    objective: Optional[str] = Field(None, max_length=500)
    target_audience: Optional[str] = Field(None, max_length=500)


@router.get("/results")
async def latest_results(result_type: str, product_id: Optional[uuid.UUID] = None,
                         limit: int = Query(1, ge=1, le=20), db: AsyncSession = Depends(get_db),
                         admin: User = Depends(require_admin)):
    """Stored agent output, newest first, with how it was produced."""
    query = (select(AgentResult, AgentExecution)
             .join(AgentExecution, AgentExecution.id == AgentResult.execution_id)
             .where(AgentResult.result_type == result_type))
    if product_id:
        query = query.where(AgentResult.related_product_id == product_id)
    rows = (await db.execute(query.order_by(desc(AgentResult.created_at)).limit(limit))).all()
    return [{
        "execution_id": str(ex.id), "mode": ex.execution_mode, "model": ex.model_name,
        "product_id": str(res.related_product_id) if res.related_product_id else None,
        "data": res.result_data, "created_at": res.created_at,
    } for res, ex in rows]


@router.post("/product/{id}")
async def analyze_product_content(id: uuid.UUID, db: AsyncSession = Depends(get_db),
                                  admin: User = Depends(require_admin)):
    return await intelligence.product_content(db, id, admin)


@router.post("/pricing/{id}")
async def analyze_pricing(id: uuid.UUID, db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return await intelligence.pricing(db, id, admin)


@router.post("/reviews/{id}")
async def analyze_reviews(id: uuid.UUID, db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return await intelligence.sentiment(db, id, admin)


@router.post("/marketing")
async def generate_marketing_campaign(payload: MarketingTriggerRequest, db: AsyncSession = Depends(get_db),
                                      admin: User = Depends(require_admin)):
    return await intelligence.marketing(db, admin, **payload.model_dump())


@router.post("/competitors/{id}")
async def analyze_competitors(id: uuid.UUID, db: AsyncSession = Depends(get_db),
                              admin: User = Depends(require_admin)):
    return await intelligence.competitors(db, id, admin)


@router.post("/operations")
async def analyze_operations(db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return await intelligence.operations(db, admin)
