from fastapi import APIRouter
from app.api.v1 import (
    auth, products, categories, orders, cart, reviews, wishlist,
    customers, inventory, analytics, competitors, pricing, marketing,
    agents, approvals, notifications, intelligence, audit
)

router = APIRouter()

router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
router.include_router(products.router, prefix="/products", tags=["Products"])
router.include_router(categories.router, prefix="/categories", tags=["Categories"])
router.include_router(orders.router, prefix="/orders", tags=["Orders"])
router.include_router(cart.router, prefix="/cart", tags=["Cart"])
router.include_router(reviews.router, prefix="/reviews", tags=["Reviews"])
router.include_router(wishlist.router, prefix="/wishlist", tags=["Wishlist"])
router.include_router(customers.router, prefix="/customers", tags=["Customers"])
router.include_router(inventory.router, prefix="/inventory", tags=["Inventory"])
router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
router.include_router(competitors.router, prefix="/competitors", tags=["Competitors"])
router.include_router(pricing.router, prefix="/pricing", tags=["Pricing"])
router.include_router(marketing.router, prefix="/marketing", tags=["Marketing"])
router.include_router(agents.router, prefix="/agents", tags=["Agents"])
router.include_router(approvals.router, prefix="/approvals", tags=["Approvals"])
router.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
router.include_router(intelligence.router, prefix="/intelligence", tags=["Intelligence"])
router.include_router(audit.router, prefix="/audit-logs", tags=["Audit"])
