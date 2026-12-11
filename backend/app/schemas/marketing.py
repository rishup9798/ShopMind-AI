from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid


class MarketingCampaignCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    objective: Optional[str] = Field(None, max_length=500)
    target_audience: Optional[dict] = None
    product_id: Optional[uuid.UUID] = None


class MarketingCampaignUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    objective: Optional[str] = Field(None, max_length=500)
    campaign_copy: Optional[str] = Field(None, max_length=5000)
    social_caption: Optional[str] = Field(None, max_length=2000)
    email_subject: Optional[str] = Field(None, max_length=255)
    email_body: Optional[str] = Field(None, max_length=10000)
    suggested_channels: Optional[List[str]] = Field(None, max_length=10)


class MarketingCampaignResponse(BaseModel):
    id: uuid.UUID
    name: str
    objective: Optional[str] = None
    target_audience: Optional[dict] = None
    product_id: Optional[uuid.UUID] = None
    campaign_copy: Optional[str] = None
    social_caption: Optional[str] = None
    email_subject: Optional[str] = None
    email_body: Optional[str] = None
    suggested_channels: Optional[List[str]] = None
    success_metrics: Optional[dict] = None
    status: str
    approval_request_id: Optional[uuid.UUID] = None
    generation_mode: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
