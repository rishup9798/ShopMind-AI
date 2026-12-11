from app.schemas.common import Money, PositiveMoney, HttpUrlStr, Name
from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime
from decimal import Decimal
import uuid


class CategoryBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductImageResponse(BaseModel):
    id: uuid.UUID
    url: str
    alt_text: Optional[str] = None
    is_primary: bool
    sort_order: int

    model_config = {"from_attributes": True}


class InventoryInfo(BaseModel):
    quantity: int
    reserved_quantity: int
    available_quantity: int
    is_low_stock: bool
    reorder_point: int

    model_config = {"from_attributes": True}


class ProductBase(BaseModel):
    name: str
    slug: str
    sku: str
    brand: Optional[str] = None
    description: Optional[str] = None
    short_description: Optional[str] = None
    price: Money
    original_price: Optional[Money] = None
    category_id: Optional[uuid.UUID] = None
    is_active: bool = True
    is_featured: bool = False
    tags: Optional[List[str]] = None
    specifications: Optional[dict] = None
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    seo_keywords: Optional[str] = None
    weight: Optional[float] = None
    dimensions: Optional[dict] = None


class ProductCreate(ProductBase):
    name: Name
    slug: Optional[str] = Field(None, max_length=255)  # generated from the name when omitted
    sku: Name
    price: PositiveMoney
    original_price: Optional[PositiveMoney] = None
    cost_price: Optional[PositiveMoney] = None
    initial_quantity: int = Field(0, ge=0, le=1_000_000)
    image_url: Optional[HttpUrlStr] = None


class ProductUpdate(BaseModel):
    name: Optional[Name] = None
    sku: Optional[Name] = None
    slug: Optional[Name] = None
    image_url: Optional[HttpUrlStr] = None
    brand: Optional[str] = None
    description: Optional[str] = None
    short_description: Optional[str] = None
    price: Optional[PositiveMoney] = None
    original_price: Optional[PositiveMoney] = None
    cost_price: Optional[PositiveMoney] = None
    category_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None
    is_featured: Optional[bool] = None
    tags: Optional[List[str]] = None
    specifications: Optional[dict] = None
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    seo_keywords: Optional[str] = None
    weight: Optional[float] = None
    dimensions: Optional[dict] = None


class ProductResponse(ProductBase):
    id: uuid.UUID
    rating: float
    review_count: int
    created_at: datetime
    updated_at: datetime
    images: Optional[List[ProductImageResponse]] = None
    inventory: Optional[InventoryInfo] = None
    category: Optional[CategoryResponse] = None

    model_config = {"from_attributes": True}


class AdminProductResponse(ProductResponse):
    """Adds internal fields that must never reach shoppers."""
    cost_price: Optional[Money] = None


class ProductListResponse(BaseModel):
    items: List[ProductResponse]
    total: int
    skip: int
    limit: int
