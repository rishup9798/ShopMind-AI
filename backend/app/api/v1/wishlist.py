from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import uuid

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.wishlist import Wishlist, WishlistItem
from app.models.product import Product
from app.models.user import User
from app.schemas.wishlist import WishlistResponse, WishlistItemResponse, AddWishlistItem
from app.api.v1.products import to_response as product_to_response

router = APIRouter()


async def get_or_create_wishlist(user_id: uuid.UUID, db: AsyncSession) -> Wishlist:
    result = await db.execute(select(Wishlist).where(Wishlist.user_id == user_id))
    wishlist = result.scalar_one_or_none()
    if not wishlist:
        wishlist = Wishlist(id=uuid.uuid4(), user_id=user_id)
        db.add(wishlist)
        await db.commit()
    return wishlist


async def build_wishlist_response(wishlist: Wishlist, db: AsyncSession) -> WishlistResponse:
    items_result = await db.execute(
        select(WishlistItem).options(
            selectinload(WishlistItem.product).selectinload(Product.images),
            selectinload(WishlistItem.product).selectinload(Product.inventory),
            selectinload(WishlistItem.product).selectinload(Product.category),
        ).where(WishlistItem.wishlist_id == wishlist.id)
    )
    items = items_result.scalars().all()
    item_responses = []
    for item in items:
        prod_resp = product_to_response(item.product) if item.product else None
        item_responses.append(WishlistItemResponse(
            id=item.id,
            product_id=item.product_id,
            added_at=item.added_at,
            product=prod_resp,
        ))
    return WishlistResponse(
        id=wishlist.id,
        user_id=wishlist.user_id,
        items=item_responses,
        created_at=wishlist.created_at,
        updated_at=wishlist.updated_at,
    )


@router.get("", response_model=WishlistResponse)
async def get_wishlist(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    wishlist = await get_or_create_wishlist(current_user.id, db)
    await db.commit()
    return await build_wishlist_response(wishlist, db)


@router.post("/items", response_model=WishlistResponse, status_code=201)
async def add_to_wishlist(
    payload: AddWishlistItem,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prod_result = await db.execute(select(Product).where(Product.id == payload.product_id))
    if not prod_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    wishlist = await get_or_create_wishlist(current_user.id, db)

    existing = await db.execute(
        select(WishlistItem).where(
            WishlistItem.wishlist_id == wishlist.id,
            WishlistItem.product_id == payload.product_id
        )
    )
    if not existing.scalar_one_or_none():
        item = WishlistItem(id=uuid.uuid4(), wishlist_id=wishlist.id, product_id=payload.product_id)
        db.add(item)
        await db.commit()

    return await build_wishlist_response(wishlist, db)


@router.delete("/items/{product_id}", response_model=WishlistResponse)
async def remove_from_wishlist(
    product_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wishlist = await get_or_create_wishlist(current_user.id, db)
    item_result = await db.execute(
        select(WishlistItem).where(
            WishlistItem.wishlist_id == wishlist.id,
            WishlistItem.product_id == product_id,
        )
    )
    item = item_result.scalar_one_or_none()
    if item:
        await db.delete(item)
        await db.commit()

    return await build_wishlist_response(wishlist, db)
