from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, and_
from sqlalchemy.orm import selectinload
import re
from typing import List, Literal, Optional
from decimal import Decimal
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.models.product import Product, ProductImage, Category
from app.models.inventory import Inventory
from app.schemas.product import ProductCreate, ProductUpdate, ProductResponse, ProductListResponse, AdminProductResponse
from app.services.events import audit
import uuid

router = APIRouter()


def build_product_query(
    category_id: Optional[uuid.UUID] = None,
    search: Optional[str] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    min_rating: Optional[float] = None,
    featured_only: bool = False,
):
    query = select(Product).options(
        selectinload(Product.images),
        selectinload(Product.inventory),
        selectinload(Product.category),
    ).where(Product.is_active == True)

    if featured_only:
        query = query.where(Product.is_featured == True)
    if category_id:
        query = query.where(Product.category_id == category_id)
    if search:
        escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        term = f"%{escaped}%"
        query = query.where(or_(*(
            column.ilike(term, escape="\\")
            for column in (Product.name, Product.description, Product.brand, Product.sku)
        )))
    if min_price is not None:
        query = query.where(Product.price >= min_price)
    if max_price is not None:
        query = query.where(Product.price <= max_price)
    if min_rating is not None:
        query = query.where(Product.rating >= min_rating)

    return query


def apply_sort(query, sort_by: Optional[str]):
    if sort_by == "price_asc":
        return query.order_by(Product.price.asc())
    elif sort_by == "price_desc":
        return query.order_by(Product.price.desc())
    elif sort_by == "rating":
        return query.order_by(Product.rating.desc())
    elif sort_by == "name":
        return query.order_by(Product.name.asc())
    else:  # newest
        return query.order_by(Product.created_at.desc())


def to_response(product: Product) -> ProductResponse:
    inv = product.inventory
    inventory_info = None
    if inv:
        from app.schemas.product import InventoryInfo
        inventory_info = InventoryInfo(
            quantity=inv.quantity,
            reserved_quantity=inv.reserved_quantity,
            available_quantity=inv.available_quantity,
            is_low_stock=inv.is_low_stock,
            reorder_point=inv.reorder_point,
        )
    return ProductResponse.model_validate({
        **{c.name: getattr(product, c.name) for c in product.__table__.columns},
        "images": product.images,
        "inventory": inventory_info,
        "category": product.category,
    })


@router.get("", response_model=ProductListResponse)
async def list_products(
    category_id: Optional[uuid.UUID] = None,
    search: Optional[str] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    min_rating: Optional[float] = None,
    sort_by: Optional[Literal["price_asc", "price_desc", "rating", "newest", "name"]] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    base_q = build_product_query(category_id, search, min_price, max_price, min_rating)
    count_result = await db.execute(select(func.count()).select_from(base_q.subquery()))
    total = count_result.scalar()

    final_q = apply_sort(base_q, sort_by).offset(skip).limit(limit)
    result = await db.execute(final_q)
    products = result.scalars().all()

    return ProductListResponse(
        items=[to_response(p) for p in products],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.get("/featured", response_model=List[ProductResponse])
async def get_featured(db: AsyncSession = Depends(get_db)):
    q = build_product_query(featured_only=True).limit(12)
    result = await db.execute(q)
    return [to_response(p) for p in result.scalars().all()]


@router.get("/categories/{category_id}", response_model=ProductListResponse)
async def products_by_category(
    category_id: uuid.UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    base_q = build_product_query(category_id=category_id)
    count_result = await db.execute(select(func.count()).select_from(base_q.subquery()))
    total = count_result.scalar()
    result = await db.execute(base_q.offset(skip).limit(limit))
    return ProductListResponse(
        items=[to_response(p) for p in result.scalars().all()],
        total=total, skip=skip, limit=limit,
    )


async def _load(db: AsyncSession, product_id: uuid.UUID) -> Optional[Product]:
    result = await db.execute(
        select(Product)
        .options(selectinload(Product.images), selectinload(Product.inventory), selectinload(Product.category))
        .where(Product.id == product_id)
        .execution_options(populate_existing=True)
    )
    return result.scalar_one_or_none()


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:200] or "product"


async def _check_unique(db: AsyncSession, column, value, label: str, exclude_id=None) -> None:
    query = select(Product.id).where(column == value)
    if exclude_id:
        query = query.where(Product.id != exclude_id)
    if (await db.execute(query.limit(1))).first():
        raise HTTPException(status_code=409, detail=f"A product with this {label} already exists")


async def _check_category(db: AsyncSession, category_id) -> None:
    if category_id and not await db.get(Category, category_id):
        raise HTTPException(status_code=400, detail="Category not found")


@router.post("", response_model=ProductResponse, status_code=201)
async def create_product(
    payload: ProductCreate,
    admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    data = payload.model_dump(exclude={"initial_quantity", "image_url"})
    await _check_unique(db, Product.sku, payload.sku, "SKU")
    await _check_category(db, payload.category_id)
    if payload.slug:
        await _check_unique(db, Product.slug, payload.slug, "slug")
    else:
        slug = _slugify(payload.name)
        if (await db.execute(select(Product.id).where(Product.slug == slug))).first():
            slug = f"{slug}-{uuid.uuid4().hex[:6]}"
        data["slug"] = slug

    product = Product(id=uuid.uuid4(), **data)
    db.add(product)
    await db.flush()
    db.add(Inventory(product_id=product.id, quantity=payload.initial_quantity))
    if payload.image_url:
        db.add(ProductImage(product_id=product.id, url=payload.image_url, alt_text=product.name, is_primary=True))
    audit(db, admin.id, "create_product", "product", product.id, None,
          {"name": product.name, "price": float(product.price)})
    await db.commit()
    return to_response(await _load(db, product.id))


@router.get("/{product_id}/admin", response_model=AdminProductResponse)
async def get_product_admin(product_id: uuid.UUID, admin=Depends(require_admin), db: AsyncSession = Depends(get_db)):
    product = await _load(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return AdminProductResponse(**to_response(product).model_dump(), cost_price=product.cost_price)


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Product).options(
            selectinload(Product.images),
            selectinload(Product.inventory),
            selectinload(Product.category),
        ).where(Product.id == product_id, Product.is_active == True)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return to_response(product)


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: uuid.UUID,
    payload: ProductUpdate,
    admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    product = await _load(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    changes = payload.model_dump(exclude_unset=True)
    for required in ("name", "sku", "slug", "price", "is_active", "is_featured"):
        if required in changes and changes[required] is None:
            changes.pop(required)
    image_url = changes.pop("image_url", None)
    if "sku" in changes:
        await _check_unique(db, Product.sku, changes["sku"], "SKU", product_id)
    if "slug" in changes:
        await _check_unique(db, Product.slug, changes["slug"], "slug", product_id)
    await _check_category(db, changes.get("category_id"))

    old_price = product.price
    for field, value in changes.items():
        setattr(product, field, value)
    if image_url:
        primary = next((i for i in product.images if i.is_primary), None)
        if primary:
            primary.url = image_url
        else:
            db.add(ProductImage(product_id=product.id, url=image_url, alt_text=product.name, is_primary=True))
    if "price" in changes and changes["price"] != old_price:
        audit(db, admin.id, "manual_price_change", "product", product.id,
              {"price": float(old_price)}, {"price": float(changes["price"])})
    audit(db, admin.id, "update_product", "product", product.id, None, {"fields": sorted(changes)})
    await db.commit()
    return to_response(await _load(db, product_id))


@router.delete("/{product_id}", status_code=204)
async def delete_product(
    product_id: uuid.UUID,
    admin=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    product = await db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.is_active = False  # soft delete keeps order history intact
    audit(db, admin.id, "deactivate_product", "product", product.id)
    await db.commit()
