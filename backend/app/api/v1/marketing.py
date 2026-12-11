import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.marketing import MarketingCampaign
from app.models.product import Product
from app.models.user import User
from app.schemas.marketing import (
    MarketingCampaignCreate, MarketingCampaignResponse, MarketingCampaignUpdate,
)
from app.services import approvals as approval_service
from app.services.events import audit

router = APIRouter()


async def _get(db: AsyncSession, id: uuid.UUID) -> MarketingCampaign:
    campaign = await db.get(MarketingCampaign, id)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign


async def _respond(db: AsyncSession, campaign: MarketingCampaign) -> MarketingCampaignResponse:
    data = MarketingCampaignResponse.model_validate(campaign)
    data.generation_mode = (campaign.target_audience or {}).get("generation_mode")
    return data


@router.get("", response_model=List[MarketingCampaignResponse])
async def list_campaigns(status_filter: Optional[str] = None, db: AsyncSession = Depends(get_db),
                         admin: User = Depends(require_admin)):
    query = select(MarketingCampaign)
    if status_filter:
        query = query.where(MarketingCampaign.status == status_filter)
    rows = (await db.execute(query.order_by(desc(MarketingCampaign.created_at)))).scalars().all()
    return [await _respond(db, r) for r in rows]


@router.post("", response_model=MarketingCampaignResponse, status_code=status.HTTP_201_CREATED)
async def create_campaign(payload: MarketingCampaignCreate, db: AsyncSession = Depends(get_db),
                          admin: User = Depends(require_admin)):
    if payload.product_id and not await db.get(Product, payload.product_id):
        raise HTTPException(status_code=400, detail="Product not found")
    campaign = MarketingCampaign(**payload.model_dump(), status="draft", created_by=admin.id)
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)
    return await _respond(db, campaign)


@router.get("/{id}", response_model=MarketingCampaignResponse)
async def get_campaign(id: uuid.UUID, db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    return await _respond(db, await _get(db, id))


@router.put("/{id}", response_model=MarketingCampaignResponse)
async def update_campaign(id: uuid.UUID, payload: MarketingCampaignUpdate,
                          db: AsyncSession = Depends(get_db), admin: User = Depends(require_admin)):
    campaign = await _get(db, id)
    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    old = {k: getattr(campaign, k) for k in changes}
    for key, value in changes.items():
        setattr(campaign, key, value)
    # Edited content must be approved again
    if campaign.status in ("approved", "rejected"):
        campaign.status = "draft"
    audit(db, admin.id, "edit_campaign", "campaign", campaign.id, old, changes)
    await db.commit()
    await db.refresh(campaign)
    return await _respond(db, campaign)


@router.post("/{id}/submit", response_model=MarketingCampaignResponse)
async def submit_campaign(id: uuid.UUID, db: AsyncSession = Depends(get_db),
                          admin: User = Depends(require_admin)):
    campaign = await _get(db, id)
    if not campaign.campaign_copy:
        raise HTTPException(status_code=400, detail="Add or generate campaign content first")
    await approval_service.submit_campaign(db, campaign, admin)
    await db.commit()
    await db.refresh(campaign)
    return await _respond(db, campaign)
