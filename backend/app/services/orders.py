"""Order lifecycle and the SIMULATED payment adapter. No real gateway is contacted.

status          payment_status   stock
payment_failed  failed           not reserved
pending (COD)   pending          reserved
processing      paid | pending   reserved
shipped         paid | pending   deducted
delivered       paid             deducted
cancelled       refunded | cancelled   released
"""
import secrets
import uuid
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.models.cart import Cart, CartItem
from app.models.inventory import Inventory
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.user import User
from app.schemas.order import OrderCreate
from app.services.events import audit, notify, notify_admins

CENT = Decimal("0.01")


def totals(subtotal: Decimal):
    tax = (subtotal * settings.TAX_RATE).quantize(CENT, ROUND_HALF_UP)
    shipping = Decimal("0.00") if subtotal > settings.FREE_SHIPPING_OVER else settings.SHIPPING_FEE
    return tax, shipping, subtotal + tax + shipping


async def load_order(db: AsyncSession, order_id) -> Optional[Order]:
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items), selectinload(Order.payment), selectinload(Order.user))
        .where(Order.id == order_id)
        .execution_options(populate_existing=True)
    )
    return result.scalar_one_or_none()


async def _find_by_key(db: AsyncSession, user_id, key: str) -> Optional[Order]:
    order_id = (await db.execute(
        select(Order.id).where(Order.user_id == user_id, Order.idempotency_key == key)
    )).scalar_one_or_none()
    return await load_order(db, order_id) if order_id else None


async def _reserve(db: AsyncSession, product_id, name: str, quantity: int) -> None:
    # Check and reserve in one statement so two buyers cannot take the same unit
    result = await db.execute(
        update(Inventory)
        .where(Inventory.product_id == product_id,
               Inventory.quantity - Inventory.reserved_quantity >= quantity)
        .values(reserved_quantity=Inventory.reserved_quantity + quantity)
    )
    if result.rowcount != 1:
        raise HTTPException(status_code=400, detail=f"Insufficient stock for {name}")


async def _warn_low_stock(db: AsyncSession, product_ids) -> None:
    rows = (await db.execute(
        select(Product.id, Product.name, Inventory.quantity, Inventory.reserved_quantity, Inventory.reorder_point)
        .join(Inventory, Inventory.product_id == Product.id)
        .where(Product.id.in_(list(product_ids)))
    )).all()
    for r in rows:
        available = r.quantity - r.reserved_quantity
        if available <= r.reorder_point:
            await notify_admins(db, "Low stock",
                                f"{r.name}: {available} available (reorder point {r.reorder_point}).",
                                "warning", "product", r.id)


async def create_order(db: AsyncSession, user: User, payload: OrderCreate, key: Optional[str]):
    """Returns (order, created). Re-sending the same Idempotency-Key returns the first order."""
    user_id = user.id
    if key:
        existing = await _find_by_key(db, user_id, key)
        if existing:
            return existing, False

    cart = (await db.execute(
        select(Cart).options(selectinload(Cart.items)).where(Cart.user_id == user_id)
    )).scalar_one_or_none()
    wanted: dict[uuid.UUID, int] = {}
    if cart and cart.items:
        for item in cart.items:
            wanted[item.product_id] = wanted.get(item.product_id, 0) + item.quantity
    else:
        for line in payload.items or []:
            wanted[line.product_id] = wanted.get(line.product_id, 0) + line.quantity
    if not wanted:
        raise HTTPException(status_code=400, detail="Cart is empty")

    lines = []
    subtotal = Decimal("0.00")
    for product_id in sorted(wanted, key=str):  # stable lock order
        quantity = wanted[product_id]
        product = await db.get(Product, product_id)
        if not product or not product.is_active:
            raise HTTPException(status_code=400, detail="A product in your cart is no longer available")
        inventory = (await db.execute(
            select(Inventory).where(Inventory.product_id == product_id)
        )).scalar_one_or_none()
        if not inventory or inventory.available_quantity < quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product.name}")
        lines.append((product, quantity))
        subtotal += product.price * quantity

    tax, shipping, total = totals(subtotal)
    card = payload.payment_method == "mock_card"
    failed = card and payload.simulate_outcome == "failure"

    order = Order(
        id=uuid.uuid4(),
        order_number=f"ORD-{datetime.now(timezone.utc):%Y%m%d}-{secrets.token_hex(4).upper()}",
        user_id=user_id,
        status="payment_failed" if failed else ("processing" if card else "pending"),
        subtotal=subtotal, tax_amount=tax, shipping_amount=shipping, total=total,
        shipping_address=payload.shipping_address.model_dump(),
        payment_method=payload.payment_method,
        payment_status="failed" if failed else ("paid" if card else "pending"),
        idempotency_key=key,
        notes=payload.notes,
    )
    db.add(order)
    try:
        await db.flush()
    except IntegrityError:
        # A concurrent request with the same key won
        await db.rollback()
        existing = await _find_by_key(db, user_id, key) if key else None
        if existing:
            return existing, False
        raise

    for product, quantity in lines:
        db.add(OrderItem(order_id=order.id, product_id=product.id, quantity=quantity,
                         unit_price=product.price, total_price=product.price * quantity,
                         product_name=product.name, product_sku=product.sku))
        if not failed:
            await _reserve(db, product.id, product.name, quantity)

    db.add(_payment_for(order, card, failed))

    if failed:
        notify(db, user_id, "Payment failed (simulated)",
               f"Payment for {order.order_number} was declined. You can retry from the order page.",
               "error", "order", order.id)
    else:
        if cart:  # a failed payment keeps the cart
            await db.execute(delete(CartItem).where(CartItem.cart_id == cart.id))
        notify(db, user_id, "Order placed", f"{order.order_number} for ${total} was received.",
               "success", "order", order.id)
        await notify_admins(db, "New order", f"{order.order_number} for ${total}.", "info", "order", order.id)
        await _warn_low_stock(db, [p.id for p, _ in lines])

    await db.commit()
    return await load_order(db, order.id), True


def _payment_for(order: Order, card: bool, failed: bool, payment: Optional[Payment] = None) -> Payment:
    payment = payment or Payment(order_id=order.id)
    payment.amount = order.total
    payment.currency = "USD"
    payment.method = order.payment_method
    payment.status = order.payment_status
    if card:
        payment.transaction_id = f"SIM-{secrets.token_hex(8).upper()}"
        payment.gateway_response = f"SIMULATED: {'declined' if failed else 'approved'}. No money moved."
    else:
        payment.transaction_id = None
        payment.gateway_response = "Cash on delivery. Nothing collected yet."
    return payment


async def retry_payment(db: AsyncSession, order: Order, outcome: str) -> Order:
    if order.status != "payment_failed":
        raise HTTPException(status_code=409, detail=f"Order is '{order.status}', there is nothing to retry")
    for item in order.items:
        product = await db.get(Product, item.product_id) if item.product_id else None
        if not product or not product.is_active or product.price != item.unit_price:
            raise HTTPException(status_code=409,
                                detail="A price or product changed since this order. Please order again.")

    failed = outcome == "failure"
    if not failed:
        claimed = await db.execute(
            update(Order).where(Order.id == order.id, Order.status == "payment_failed")
            .values(status="processing", payment_status="paid")
        )
        if claimed.rowcount != 1:
            raise HTTPException(status_code=409, detail="This payment was already processed")
        order.status, order.payment_status = "processing", "paid"
        for item in order.items:
            await _reserve(db, item.product_id, item.product_name, item.quantity)
        cart = (await db.execute(select(Cart).where(Cart.user_id == order.user_id))).scalar_one_or_none()
        if cart:
            await db.execute(delete(CartItem).where(
                CartItem.cart_id == cart.id, CartItem.product_id.in_([i.product_id for i in order.items])))
        await notify_admins(db, "New order", f"{order.order_number} for ${order.total}.", "info", "order", order.id)
        await _warn_low_stock(db, [i.product_id for i in order.items])

    _payment_for(order, True, failed, order.payment)
    await db.commit()
    return await load_order(db, order.id)


async def cancel_order(db: AsyncSession, order: Order, actor: User) -> Order:
    previous = order.status
    if previous not in ("pending", "processing", "payment_failed"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel order with status '{previous}'")
    payment_status = "refunded" if order.payment_status == "paid" else "cancelled"
    claimed = await db.execute(
        update(Order).where(Order.id == order.id, Order.status == previous)
        .values(status="cancelled", payment_status=payment_status)
    )
    if claimed.rowcount != 1:
        raise HTTPException(status_code=409, detail="The order changed, please reload")
    if previous != "payment_failed":
        for item in order.items:
            await db.execute(
                update(Inventory).where(Inventory.product_id == item.product_id,
                                        Inventory.reserved_quantity >= item.quantity)
                .values(reserved_quantity=Inventory.reserved_quantity - item.quantity)
            )
    if order.payment:
        order.payment.status = payment_status
        if payment_status == "refunded":
            order.payment.gateway_response = "SIMULATED: refunded. No money moved."
    audit(db, actor.id, "cancel_order", "order", order.id, {"status": previous}, {"status": "cancelled"})
    notify(db, order.user_id, "Order cancelled", f"{order.order_number} was cancelled.", "warning", "order", order.id)
    await db.commit()
    return await load_order(db, order.id)


NEXT_STATUS = {"pending": "processing", "processing": "shipped", "shipped": "delivered"}


async def advance_order(db: AsyncSession, order: Order, new_status: str, actor: User) -> Order:
    previous = order.status
    if NEXT_STATUS.get(previous) != new_status:
        raise HTTPException(status_code=400, detail=f"Cannot move an order from '{previous}' to '{new_status}'")
    claimed = await db.execute(
        update(Order).where(Order.id == order.id, Order.status == previous).values(status=new_status)
    )
    if claimed.rowcount != 1:
        raise HTTPException(status_code=409, detail="The order changed, please reload")

    if new_status == "shipped":
        for item in order.items:
            await db.execute(
                update(Inventory).where(Inventory.product_id == item.product_id,
                                        Inventory.reserved_quantity >= item.quantity)
                .values(quantity=Inventory.quantity - item.quantity,
                        reserved_quantity=Inventory.reserved_quantity - item.quantity)
            )
    if new_status == "delivered" and order.payment_status == "pending":
        order.payment_status = "paid"  # cash collected on delivery
        if order.payment:
            order.payment.status = "paid"
            order.payment.gateway_response = "Cash on delivery marked as collected."

    audit(db, actor.id, "update_order_status", "order", order.id, {"status": previous}, {"status": new_status})
    notify(db, order.user_id, "Order update", f"{order.order_number} is now {new_status}.", "info", "order", order.id)
    await db.commit()
    return await load_order(db, order.id)
