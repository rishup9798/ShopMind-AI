from app.schemas.common import Money, PositiveMoney, HttpUrlStr, Name
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from decimal import Decimal
import uuid


class PricingRecommendationResponse(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    current_price: Money
    recommended_price: Money
    minimum_safe_price: Money
    estimated_margin: Optional[float] = None
    competitor_price_min: Optional[Money] = None
    competitor_price_max: Optional[Money] = None
    reasoning: Optional[str] = None
    confidence: Optional[float] = None
    status: str
    approval_request_id: Optional[uuid.UUID] = None
    product_name: Optional[str] = None
    generated_by: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
