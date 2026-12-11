from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
import uuid
from app.schemas.product import ProductResponse


class WishlistItemResponse(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    added_at: datetime
    product: Optional[ProductResponse] = None

    model_config = {"from_attributes": True}


class WishlistResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    items: List[WishlistItemResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AddWishlistItem(BaseModel):
    product_id: uuid.UUID
