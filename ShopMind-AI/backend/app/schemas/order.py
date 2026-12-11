from app.schemas.common import Money, PositiveMoney, HttpUrlStr, Name
from pydantic import BaseModel, EmailStr, Field
from typing import Literal, Optional, List
from datetime import datetime
from decimal import Decimal
import uuid


class OrderItemResponse(BaseModel):
    id: uuid.UUID
    product_id: Optional[uuid.UUID] = None
    product_name: str
    product_sku: Optional[str] = None
    quantity: int
    unit_price: Money
    total_price: Money

    model_config = {"from_attributes": True}


class OrderLine(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(ge=1, le=999)


class ShippingAddress(BaseModel):
    full_name: str = Field(min_length=1, max_length=255)
    email: Optional[EmailStr] = None
    phone: str = Field(min_length=3, max_length=50)
    address: str = Field(min_length=1, max_length=500)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    pincode: str = Field(min_length=2, max_length=20)
    country: Optional[str] = Field(None, max_length=100)


PaymentMethod = Literal["mock_card", "cod"]
SimulatedOutcome = Literal["success", "failure"]


class OrderCreate(BaseModel):
    shipping_address: ShippingAddress
    payment_method: PaymentMethod = "cod"
    simulate_outcome: SimulatedOutcome = "success"  # mock_card only; no real gateway exists
    notes: Optional[str] = Field(None, max_length=1000)
    items: Optional[List[OrderLine]] = Field(None, max_length=100)  # used only when the server cart is empty


class PaymentRetry(BaseModel):
    simulate_outcome: SimulatedOutcome = "success"


class OrderStatusUpdate(BaseModel):
    status: Literal["processing", "shipped", "delivered"]


class PaymentResponse(BaseModel):
    status: str
    method: Optional[str] = None
    amount: Money
    currency: str
    transaction_id: Optional[str] = None
    gateway_response: Optional[str] = None

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: uuid.UUID
    order_number: str
    user_id: uuid.UUID
    status: str
    subtotal: Money
    tax_amount: Money
    shipping_amount: Money
    total: Money
    shipping_address: Optional[dict] = None
    payment_method: Optional[str] = None
    payment_status: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    items: Optional[List[OrderItemResponse]] = None
    payment: Optional[PaymentResponse] = None
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None

    model_config = {"from_attributes": True}


class OrderListResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    skip: int
    limit: int
