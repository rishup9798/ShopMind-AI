"""Human approval: the only path by which an agent suggestion changes business records."""
import uuid
from decimal import Decimal, InvalidOperation
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.approval import ApprovalRequest
from app.models.inventory import Inventory
from app.models.marketing import MarketingCampaign
from app.models.pricing import PricingRecommendation
from app.models.product import Product
from app.models.user import User
from app.services.events import audit, notify_admins

CONTENT_FIELDS = {
    "short_description": 500, "description": 10000, "meta_title": 255,
    "meta_description": 500, "seo_keywords": 500, "tags": None,
}
OPEN_STATES = ("pending", "changes_requested")


async def open_request(db: AsyncSession, request_type: str, entity_id) -> Optional[ApprovalRequest]:
    return (await db.execute(
        select(ApprovalRequest).where(
            ApprovalRequest.request_type == request_type,
            ApprovalRequest.related_entity_id == str(entity_id),
            ApprovalRequest.status.in_(OPEN_STATES),
        ).limit(1)
    )).scalar_one_or_none()


async def create_request(db: AsyncSession, *, request_type: str, title: str, description: str,
                         proposed: dict, previous: Optional[dict], entity_type: str, entity_id,
                         user: User) -> ApprovalRequest:
    """A newer proposal for the same thing replaces the open one."""
    old = await open_request(db, request_type, entity_id)
    if old:
        old.status = "superseded"
        await _mark_pricing(db, old.id, "superseded")
    req = ApprovalRequest(
        id=uuid.uuid4(), request_type=request_type, status="pending", title=title[:255],
        description=description, proposed_data=proposed, previous_data=previous,
        related_entity_type=entity_type, related_entity_id=str(entity_id), submitted_by=user.id,
    )
    db.add(req)
    await db.flush()
    await notify_admins(db, "Approval needed", title, "info", "approval", req.id)
    return req


async def submit_campaign(db: AsyncSession, campaign: MarketingCampaign, user: User,
                          mode: Optional[str] = None) -> ApprovalRequest:
    label = " [DEMO output]" if mode == "demo" else ""
    req = await create_request(
        db, request_type="campaign_publish", title=f"Review campaign: {campaign.name}",
        description=f"Objective: {campaign.objective or 'not set'}.{label}",
        proposed={"campaign_name": campaign.name, "email_subject": campaign.email_subject,
                  "channels": campaign.suggested_channels},
        previous=None, entity_type="campaign", entity_id=campaign.id, user=user,
    )
    campaign.status = "pending_approval"
    campaign.approval_request_id = req.id
    return req


async def _mark_pricing(db: AsyncSession, request_id, status: str) -> None:
    await db.execute(update(PricingRecommendation)
                     .where(PricingRecommendation.approval_request_id == request_id)
                     .values(status=status))


def _money(value) -> Decimal:
    try:
        amount = Decimal(str(value))
        if not amount.is_finite() or amount <= 0 or amount >= Decimal("100000000"):
            raise InvalidOperation
        return amount.quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        raise HTTPException(status_code=422, detail="Price must be a positive amount")


def validate_edit(request_type: str, current: dict, edit: dict) -> dict:
    """Only the proposed values may be edited, and only the ones that will be applied."""
    allowed = {"price_change": {"recommended_price"}, "content_update": set(CONTENT_FIELDS),
               "reorder": {"quantity"}}.get(request_type)
    if allowed is None:
        raise HTTPException(status_code=400, detail="Edit campaigns from the Marketing page")
    if not edit or set(edit) - allowed:
        raise HTTPException(status_code=422, detail=f"Editable fields: {', '.join(sorted(allowed))}")
    for key, value in edit.items():
        if key == "recommended_price":
            edit[key] = float(_money(value))
        elif key == "quantity":
            if type(value) is not int or not 1 <= value <= 1_000_000:
                raise HTTPException(status_code=422, detail="Quantity must be a positive whole number")
        elif key == "tags":
            if not isinstance(value, list) or not all(isinstance(t, str) and len(t) <= 50 for t in value):
                raise HTTPException(status_code=422, detail="Tags must be a list of short strings")
        elif not isinstance(value, str) or len(value) > CONTENT_FIELDS[key]:
            raise HTTPException(status_code=422, detail=f"{key} is too long or not text")
    return {**current, **edit}


async def _entity(db: AsyncSession, model, entity_id: Optional[str]):
    try:
        row = await db.get(model, uuid.UUID(str(entity_id)))
    except ValueError:
        row = None
    if row is None:
        raise HTTPException(status_code=409, detail="The record this request refers to no longer exists")
    return row


async def apply(db: AsyncSession, req: ApprovalRequest, admin: User) -> None:
    """Apply an approved proposal. Raises (and so rolls everything back) if it cannot be applied."""
    data = req.proposed_data or {}

    if req.request_type == "price_change":
        product = await _entity(db, Product, req.related_entity_id)
        new_price = _money(data.get("recommended_price"))
        seen = (req.previous_data or {}).get("current_price")
        if seen is not None and product.price != Decimal(str(seen)).quantize(Decimal("0.01")):
            raise HTTPException(status_code=409,
                                detail="The price changed after this recommendation. Reject it and run pricing again.")
        if product.cost_price is not None and new_price < product.cost_price:
            raise HTTPException(status_code=422, detail=f"Price is below cost (${product.cost_price})")
        old_price = product.price
        product.price = new_price
        await _mark_pricing(db, req.id, "approved")
        audit(db, admin.id, "approve_price_change", "product", product.id,
              {"price": float(old_price)}, {"price": float(new_price), "approval_id": str(req.id)})

    elif req.request_type == "content_update":
        product = await _entity(db, Product, req.related_entity_id)
        changes = {k: v for k, v in data.items() if k in CONTENT_FIELDS}
        if not changes:
            raise HTTPException(status_code=422, detail="Nothing to apply")
        old = {k: getattr(product, k) for k in changes}
        for key, value in changes.items():
            setattr(product, key, value)
        audit(db, admin.id, "approve_content_update", "product", product.id, old, changes)

    elif req.request_type == "campaign_publish":
        campaign = await _entity(db, MarketingCampaign, req.related_entity_id)
        campaign.status = "approved"  # approval only: nothing is sent or published
        audit(db, admin.id, "approve_campaign", "campaign", campaign.id, None, {"status": "approved"})

    elif req.request_type == "reorder":
        product = await _entity(db, Product, req.related_entity_id)
        inv = (await db.execute(
            select(Inventory).where(Inventory.product_id == product.id).with_for_update()
        )).scalar_one_or_none()
        if inv is None:
            raise HTTPException(status_code=409, detail="No inventory record for this product")
        quantity = int(data.get("quantity", 0))
        if quantity < 1:
            raise HTTPException(status_code=422, detail="Reorder quantity must be positive")
        old = inv.incoming_quantity
        inv.incoming_quantity = old + quantity  # stock itself changes only when goods are received
        audit(db, admin.id, "approve_reorder", "product", product.id,
              {"incoming_quantity": old}, {"incoming_quantity": inv.incoming_quantity})

    else:
        raise HTTPException(status_code=422, detail=f"Unknown request type '{req.request_type}'")


async def release(db: AsyncSession, req: ApprovalRequest, outcome: str) -> None:
    """Update linked records when a request is rejected or sent back."""
    if req.request_type == "price_change":
        await _mark_pricing(db, req.id, outcome)
    elif req.request_type == "campaign_publish":
        campaign = (await db.execute(
            select(MarketingCampaign).where(MarketingCampaign.approval_request_id == req.id)
        )).scalar_one_or_none()
        if campaign:
            campaign.status = "rejected" if outcome == "rejected" else "draft"
