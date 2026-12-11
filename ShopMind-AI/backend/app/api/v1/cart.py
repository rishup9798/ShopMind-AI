from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from decimal import Decimal
import uuid

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.models.inventory import Inventory
from app.models.user import User
from app.schemas.cart import CartResponse, CartItemResponse, AddCartItem, UpdateCartItem

router = APIRouter()

CART_LOAD = (
    selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.images),
    selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.inventory),
    selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.category),
)


async def check_stock(db: AsyncSession, product: Product, quantity: int) -> None:
    inv = (await db.execute(select(Inventory).where(Inventory.product_id == product.id))).scalar_one_or_none()
    available = inv.available_quantity if inv else 0
    if quantity > available:
        raise HTTPException(status_code=400, detail=f"Only {max(available, 0)} of {product.name} available")


async def get_or_create_cart(user_id: uuid.UUID, db: AsyncSession) -> Cart:
    result = await db.execute(
        select(Cart).options(selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.images),
                            selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.inventory),
                            selectinload(Cart.items).selectinload(CartItem.product).selectinload(Product.category))
        .where(Cart.user_id == user_id)
    )
    cart = result.scalar_one_or_none()
    if not cart:
        cart = Cart(id=uuid.uuid4(), user_id=user_id)
        db.add(cart)
        await db.commit()
    return cart


def build_cart_response(cart: Cart) -> CartResponse:
    items = []
    total_price = Decimal("0.00")
    for item in cart.items:
        from app.schemas.product import ProductResponse, ProductImageResponse
        prod = item.product
        prod_response = None
        if prod:
            from app.api.v1.products import to_response
            prod_response = to_response(prod)
            total_price += prod.price * item.quantity
        items.append(CartItemResponse(
            id=item.id,
            product_id=item.product_id,
            quantity=item.quantity,
            product=prod_response,
        ))
    return CartResponse(
        id=cart.id,
        user_id=cart.user_id,
        items=items,
        total_items=sum(i.quantity for i in cart.items),
        total_price=total_price,
        created_at=cart.created_at,
        updated_at=cart.updated_at,
    )


@router.get("", response_model=CartResponse)
async def get_cart(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    cart = await get_or_create_cart(current_user.id, db)
    await db.commit()
    result = await db.execute(
        select(Cart).options(*CART_LOAD)
        .where(Cart.id == cart.id)
        .execution_options(populate_existing=True)
    )
    cart = result.scalar_one()
    return build_cart_response(cart)


@router.post("/items", response_model=CartResponse, status_code=201)
async def add_item(
    payload: AddCartItem,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Validate product
    prod_result = await db.execute(select(Product).where(Product.id == payload.product_id, Product.is_active == True))
    product = prod_result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    cart = await get_or_create_cart(current_user.id, db)

    # Check if item already in cart (upsert)
    item_result = await db.execute(
        select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == payload.product_id)
    )
    existing = item_result.scalar_one_or_none()
    await check_stock(db, product, payload.quantity + (existing.quantity if existing else 0))
    if existing:
        existing.quantity += payload.quantity
        db.add(existing)
    else:
        item = CartItem(id=uuid.uuid4(), cart_id=cart.id, product_id=payload.product_id, quantity=payload.quantity)
        db.add(item)

    await db.commit()

    result = await db.execute(
        select(Cart).options(*CART_LOAD)
        .where(Cart.id == cart.id)
        .execution_options(populate_existing=True)
    )
    return build_cart_response(result.scalar_one())


@router.put("/items/{product_id}", response_model=CartResponse)
async def update_item(
    product_id: uuid.UUID,
    payload: UpdateCartItem,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cart = await get_or_create_cart(current_user.id, db)
    item_result = await db.execute(
        select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == product_id)
    )
    item = item_result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")

    if payload.quantity <= 0:
        await db.delete(item)
    else:
        if payload.quantity > item.quantity:
            await check_stock(db, await db.get(Product, product_id), payload.quantity)
        item.quantity = payload.quantity
        db.add(item)

    await db.commit()
    result = await db.execute(
        select(Cart).options(*CART_LOAD)
        .where(Cart.id == cart.id)
        .execution_options(populate_existing=True)
    )
    return build_cart_response(result.scalar_one())


@router.delete("/items/{product_id}", response_model=CartResponse)
async def remove_item(
    product_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cart = await get_or_create_cart(current_user.id, db)
    item_result = await db.execute(
        select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == product_id)
    )
    item = item_result.scalar_one_or_none()
    if item:
        await db.delete(item)
        await db.commit()

    result = await db.execute(
        select(Cart).options(*CART_LOAD)
        .where(Cart.id == cart.id)
        .execution_options(populate_existing=True)
    )
    return build_cart_response(result.scalar_one())


@router.delete("", response_model=dict)
async def clear_cart(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cart = await get_or_create_cart(current_user.id, db)
    items_result = await db.execute(select(CartItem).where(CartItem.cart_id == cart.id))
    for item in items_result.scalars().all():
        await db.delete(item)
    await db.commit()
    return {"message": "Cart cleared"}
