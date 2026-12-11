from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


class RevenueTrend(BaseModel):
    date: str
    revenue: float


class OrderTrend(BaseModel):
    date: str
    count: int


class TopProduct(BaseModel):
    name: str
    revenue: float
    units_sold: int


class CategoryPerformance(BaseModel):
    name: str
    revenue: float
    percentage: float


class RecentOrder(BaseModel):
    order_number: str
    customer_name: Optional[str] = None
    total: float
    status: str
    created_at: datetime


class InventoryAlert(BaseModel):
    product_name: str
    available_quantity: int
    reorder_point: int


class AnalyticsOverview(BaseModel):
    total_revenue: float
    total_orders: int
    avg_order_value: float
    total_customers: int
    revenue_trend: List[RevenueTrend]
    order_trend: List[OrderTrend]
    top_products: List[TopProduct]
    category_performance: List[CategoryPerformance]
    recent_orders: List[RecentOrder]
    inventory_alerts: List[InventoryAlert]
