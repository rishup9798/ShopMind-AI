from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid


class ReviewCreate(BaseModel):
    product_id: uuid.UUID
    rating: int = Field(..., ge=1, le=5)
    title: Optional[str] = Field(None, max_length=255)
    body: Optional[str] = Field(None, max_length=5000)


class ReviewResponse(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    user_id: uuid.UUID
    rating: int
    title: Optional[str] = None
    body: Optional[str] = None
    is_verified_purchase: bool
    is_approved: bool
    sentiment_score: Optional[float] = None
    created_at: datetime
    updated_at: datetime
    reviewer_name: Optional[str] = None
    product_name: Optional[str] = None

    model_config = {"from_attributes": True}


class ReviewListResponse(BaseModel):
    items: list[ReviewResponse]
    total: int
    skip: int
    limit: int
