from app.schemas.common import Money, PositiveMoney, HttpUrlStr, Name
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
import uuid
from app.schemas.product import ProductResponse


class CartItemResponse(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    quantity: int
    product: Optional[ProductResponse] = None

    model_config = {"from_attributes": True}


class CartResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    items: List[CartItemResponse] = []
    total_items: int = 0
    total_price: Money = Decimal("0.00")
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AddCartItem(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(1, ge=1, le=999)


class UpdateCartItem(BaseModel):
    quantity: int = Field(ge=0, le=999)  # 0 removes the line
