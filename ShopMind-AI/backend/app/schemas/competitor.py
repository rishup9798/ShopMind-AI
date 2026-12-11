from app.schemas.common import Money, PositiveMoney, HttpUrlStr, Name
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
import uuid


class CompetitorBase(BaseModel):
    name: str
    website_url: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True


class CompetitorCreate(CompetitorBase):
    name: Name
    website_url: Optional[HttpUrlStr] = None


class CompetitorResponse(CompetitorBase):
    id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class CompetitorProductBase(BaseModel):
    competitor_id: uuid.UUID
    our_product_id: Optional[uuid.UUID] = None
    name: str
    url: Optional[str] = None
    price: Optional[Money] = None
    features: Optional[dict] = None
    data_source: Optional[str] = None
    notes: Optional[str] = None


class CompetitorProductCreate(CompetitorProductBase):
    """Every price needs a stated source: the agents only ever quote these records."""
    our_product_id: uuid.UUID
    name: Name
    price: PositiveMoney
    url: Optional[HttpUrlStr] = None
    data_source: str = Field(min_length=3, max_length=100)
    observed_at: Optional[datetime] = None


class CompetitorProductResponse(CompetitorProductBase):
    competitor_name: Optional[str] = None
    our_product_name: Optional[str] = None
    our_price: Optional[Money] = None
    id: uuid.UUID
    last_updated: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
