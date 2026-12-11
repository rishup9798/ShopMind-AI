from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from datetime import datetime, timedelta, timezone
from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.order import Order, OrderItem
from app.models.product import Product, Category
from app.models.inventory import Inventory
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsOverview, RevenueTrend, OrderTrend, TopProduct,
    CategoryPerformance, RecentOrder, InventoryAlert
)

router = APIRouter()

# Revenue = booked orders (includes unpaid cash-on-delivery); all payments are simulated
NOT_BOOKED = ("cancelled", "payment_failed")


@router.get("/overview", response_model=AnalyticsOverview)
async def get_analytics_overview(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    # Totals over booked orders
    orders_res = await db.execute(
        select(
            func.coalesce(func.sum(Order.total), 0).label("revenue"),
            func.count(Order.id).label("count")
        ).where(Order.status.not_in(NOT_BOOKED))
    )
    total_rev_row = orders_res.first()
    total_revenue = float(total_rev_row.revenue) if total_rev_row else 0.0
    total_orders = int(total_rev_row.count) if total_rev_row else 0
    avg_order_value = round(total_revenue / total_orders, 2) if total_orders > 0 else 0.0

    # Total customers
    users_res = await db.execute(
        select(func.count(User.id)).where(User.role == "customer")
    )
    total_customers = users_res.scalar() or 0

    # 30-day trends
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    recent_orders_query = await db.execute(
        select(Order)
        .where(Order.created_at >= thirty_days_ago)
        .order_by(Order.created_at.asc())
    )
    orders_30d = recent_orders_query.scalars().all()

    rev_map = {}
    ord_map = {}
    for i in range(30):
        d_str = (datetime.now(timezone.utc) - timedelta(days=29 - i)).strftime("%Y-%m-%d")
        rev_map[d_str] = 0.0
        ord_map[d_str] = 0

    for ord in orders_30d:
        if ord.created_at:
            d_str = ord.created_at.strftime("%Y-%m-%d")
            if d_str in rev_map and ord.status not in NOT_BOOKED:
                rev_map[d_str] += float(ord.total or 0)
                ord_map[d_str] += 1

    revenue_trend = [RevenueTrend(date=k, revenue=round(v, 2)) for k, v in rev_map.items()]
    order_trend = [OrderTrend(date=k, count=v) for k, v in ord_map.items()]

    # Top selling products
    top_items_res = await db.execute(
        select(
            OrderItem.product_name,
            func.sum(OrderItem.quantity).label("units"),
            func.sum(OrderItem.total_price).label("revenue")
        )
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.status.not_in(NOT_BOOKED))
        .group_by(OrderItem.product_name)
        .order_by(desc("revenue"))
        .limit(5)
    )
    top_products = [
        TopProduct(name=row.product_name or "Product", revenue=round(float(row.revenue or 0), 2), units_sold=int(row.units or 0))
        for row in top_items_res.all()
    ]

    # Category performance
    cat_res = await db.execute(
        select(Category.name, func.sum(OrderItem.total_price).label("revenue"))
        .join(Product, Product.category_id == Category.id)
        .join(OrderItem, OrderItem.product_id == Product.id)
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.status.not_in(NOT_BOOKED))
        .group_by(Category.name)
    )
    cat_rows = cat_res.all()
    cat_total = sum(float(r.revenue or 0) for r in cat_rows)
    category_performance = [
        CategoryPerformance(
            name=row.name,
            revenue=round(float(row.revenue or 0), 2),
            percentage=round((float(row.revenue or 0) / cat_total * 100), 1) if cat_total > 0 else 0.0
        )
        for row in cat_rows
    ]

    # Recent orders
    recent_res = await db.execute(
        select(Order, User.full_name).join(User, User.id == Order.user_id)
        .order_by(desc(Order.created_at)).limit(8)
    )
    recent_orders_list = recent_res.all()
    recent_orders = [
        RecentOrder(
            order_number=o.order_number,
            customer_name=name,
            total=round(float(o.total or 0), 2),
            status=o.status,
            created_at=o.created_at or datetime.now(timezone.utc)
        )
        for o, name in recent_orders_list
    ]

    # Inventory alerts (available <= reorder_point)
    inv_res = await db.execute(
        select(Product.name, Inventory.quantity, Inventory.reserved_quantity, Inventory.reorder_point)
        .join(Inventory, Inventory.product_id == Product.id)
        .where(Product.is_active, (Inventory.quantity - Inventory.reserved_quantity) <= Inventory.reorder_point)
        .limit(10)
    )
    inventory_alerts = [
        InventoryAlert(
            product_name=row.name,
            available_quantity=max(0, row.quantity - row.reserved_quantity),
            reorder_point=row.reorder_point
        )
        for row in inv_res.all()
    ]

    return AnalyticsOverview(
        total_revenue=round(total_revenue, 2),
        total_orders=total_orders,
        avg_order_value=avg_order_value,
        total_customers=total_customers,
        revenue_trend=revenue_trend,
        order_trend=order_trend,
        top_products=top_products,
        category_performance=category_performance,
        recent_orders=recent_orders,
        inventory_alerts=inventory_alerts,
    )
