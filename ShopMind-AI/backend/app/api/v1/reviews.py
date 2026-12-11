from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
import uuid

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.review import Review
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.user import User
from app.services.events import notify_admins
from app.schemas.review import ReviewCreate, ReviewResponse, ReviewListResponse

router = APIRouter()


@router.post("", response_model=ReviewResponse, status_code=201)
async def create_review(
    payload: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Check product exists
    prod_result = await db.execute(
        select(Product).where(Product.id == payload.product_id, Product.is_active))
    if not prod_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    # Check if already reviewed
    existing = await db.execute(
        select(Review).where(Review.product_id == payload.product_id, Review.user_id == current_user.id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already reviewed this product")

    # Check verified purchase
    is_verified = False
    order_check = await db.execute(
        select(OrderItem).join(Order).where(
            Order.user_id == current_user.id,
            OrderItem.product_id == payload.product_id,
            Order.status.in_(["delivered", "shipped"]),
        ).limit(1)
    )
    if order_check.scalar_one_or_none():
        is_verified = True

    review = Review(
        id=uuid.uuid4(),
        product_id=payload.product_id,
        user_id=current_user.id,
        rating=payload.rating,
        title=payload.title,
        body=payload.body,
        is_verified_purchase=is_verified,
        is_approved=True,
    )
    db.add(review)
    await db.flush()

    # Update product rating
    rating_result = await db.execute(
        select(func.avg(Review.rating), func.count(Review.id))
        .where(Review.product_id == payload.product_id, Review.is_approved == True)
    )
    avg_rating, review_count = rating_result.one()

    prod_result = await db.execute(select(Product).where(Product.id == payload.product_id))
    product = prod_result.scalar_one()
    product.rating = float(avg_rating or 0)
    product.review_count = review_count or 0
    db.add(product)
    await notify_admins(db, "New review", f"{payload.rating}-star review for {product.name}.",
                        "info", "product", product.id)
    await db.commit()
    await db.refresh(review)

    response_data = ReviewResponse.model_validate(review)
    response_data.reviewer_name = current_user.full_name
    return response_data


@router.get("", response_model=ReviewListResponse)
async def list_reviews(
    product_id: Optional[uuid.UUID] = None,
    rating: Optional[int] = Query(None, ge=1, le=5),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    query = select(Review).where(Review.is_approved == True)
    if product_id:
        query = query.where(Review.product_id == product_id)
    if rating:
        query = query.where(Review.rating == rating)

    count_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = count_result.scalar()

    result = await db.execute(query.order_by(Review.created_at.desc()).offset(skip).limit(limit))
    reviews = result.scalars().all()

    # Get reviewer names
    items = []
    for r in reviews:
        user_result = await db.execute(select(User).where(User.id == r.user_id))
        user = user_result.scalar_one_or_none()
        resp = ReviewResponse.model_validate(r)
        resp.reviewer_name = user.full_name if user else None
        product = await db.get(Product, r.product_id)
        resp.product_name = product.name if product else None
        items.append(resp)

    return ReviewListResponse(items=items, total=total, skip=skip, limit=limit)


@router.get("/{review_id}", response_model=ReviewResponse)
async def get_review(review_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Review).where(Review.id == review_id, Review.is_approved))
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    user_result = await db.execute(select(User).where(User.id == review.user_id))
    user = user_result.scalar_one_or_none()
    resp = ReviewResponse.model_validate(review)
    resp.reviewer_name = user.full_name if user else None
    return resp
