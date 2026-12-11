"""Create the schema (Alembic) and load demo data.

    python seed.py             load demo data into an empty database
    python seed.py --if-empty  same, but do nothing quietly if data exists
    python seed.py --reset     DELETE ALL DATA, then load demo data (development only)
"""
import argparse
import asyncio
import random
import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import MetaData, select

from app.core.config import settings
from app.core.database import AsyncSessionLocal, async_engine
from app.core.security import hash_password
from app.models.competitor import Competitor, CompetitorProduct
from app.models.inventory import Inventory
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.models.product import Category, Product, ProductImage
from app.models.review import Review
from app.models.user import User
from app.services import intelligence
from app.services.orders import totals


def utcnow():
    return datetime.now(timezone.utc)


async def seed():
    random.seed(42)
    admin_pw = hash_password(settings.SEED_ADMIN_PASSWORD)
    cust_pw = hash_password(settings.SEED_CUSTOMER_PASSWORD)

    async with AsyncSessionLocal() as session:
        print("Seeding Users...")
        admin = User(
            email="admin@shopmind.ai",
            hashed_password=admin_pw,
            full_name="Sarah Jenkins",
            role="admin",
            is_active=True,
            phone="+1 (555) 019-2834",
            address={"city": "San Francisco", "state": "CA", "country": "US"}
        )
        session.add(admin)

        customers = []
        customer_names = [
            "Alexander Wright", "Elena Rostova", "Marcus Vance", "Priya Sharma",
            "Liam O'Connor", "Chloe Dupont", "David Kim", "Sophia Chen",
            "Gabriel Silva", "Amara Okafor"
        ]
        for i, name in enumerate(customer_names, 1):
            cust = User(
                email=f"customer{i}@test.com",
                hashed_password=cust_pw,
                full_name=name,
                role="customer",
                is_active=True,
                phone=f"+1 (555) 014-77{i:02d}",
                address={"city": "Seattle", "state": "WA", "pincode": "98101", "address": f"{i * 120} Pine Street"}
            )
            session.add(cust)
            customers.append(cust)
        await session.flush()

        print("Seeding Categories...")
        categories_data = [
            ("Electronics", "electronics", "Premium high-performance electronics, audio systems, and workspace hardware.", "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600"),
            ("Fashion", "fashion", "Contemporary apparel, handcrafted textiles, and seasonal essentials.", "https://images.unsplash.com/photo-1445205170230-053b83016050?w=600"),
            ("Home & Living", "home-living", "Minimalist home furnishings, artisanal decor, and ergonomic accents.", "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600"),
            ("Sports & Fitness", "sports-fitness", "Engineered training gear, endurance equipment, and wellness accessories.", "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600"),
            ("Accessories", "accessories", "Precision horology, full-grain leather goods, and travel utilities.", "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"),
        ]
        cat_objs = {}
        for name, slug, desc, img in categories_data:
            cat = Category(name=name, slug=slug, description=desc, image_url=img, is_active=True)
            session.add(cat)
            cat_objs[slug] = cat
        await session.flush()

        print("Seeding 30 Products...")
        raw_products = [
            # Electronics
            ("Aura Pro Wireless ANC Headphones", "electronics", "Aura", 299.99, 349.99, 140.00, "Studio-grade acoustic monitors with hybrid active noise cancellation and 40-hour lithium battery life.", "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600", ["audio", "wireless", "anc"], {"Bluetooth": "5.3", "Battery": "40 hrs", "Weight": "250g"}),
            ("NovaDesk Ergonomic Mechanical Keyboard", "electronics", "Nova", 179.99, 199.99, 85.00, "Hot-swappable custom tactile switches housed in CNC-machined aerospace aluminum.", "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600", ["keyboard", "desk", "aluminum"], {"Layout": "75%", "Switches": "Tactile Violet", "Connectivity": "Tri-Mode"}),
            ("Vantage 4K Ultra-Wide Curved Monitor", "electronics", "Vantage", 649.99, 729.99, 320.00, "34-inch color-calibrated IPS display with 165Hz refresh rate and 99% DCI-P3 coverage.", "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600", ["display", "4k", "ultrawide"], {"Panel": "IPS Curved 1900R", "Refresh": "165Hz", "Ports": "USB-C 90W PD"}),
            ("Pulse True Wireless Earbuds", "electronics", "Pulse", 129.99, 149.99, 50.00, "Ultra-compact IPX7 water-resistant earbuds engineered for intense athletic training.", "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600", ["audio", "waterproof", "sports"], {"Driver": "10mm Graphene", "Battery": "8+24 hrs", "Rating": "IPX7"}),
            ("Lumen Studio Smart Ambient Lightbar", "electronics", "Lumen", 89.99, 99.99, 38.00, "Dynamic auto-dimming monitor lightbar with high CRI index and touch slider controls.", "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600", ["lighting", "desk", "minimalist"], {"CRI": "Ra>95", "Color Temp": "2700K-6500K", "Power": "USB 5V"}),
            ("Terra 100W GaN Fast Desktop Charger", "electronics", "Terra", 69.99, 79.99, 28.00, "Quad-port Gallium Nitride power adapter powering dual laptops and handheld peripherals simultaneously.", "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600", ["charger", "gan", "power"], {"Total Wattage": "100W", "Ports": "3x USB-C, 1x USB-A"}),

            # Fashion
            ("Merino Wool Minimalist Crewneck", "fashion", "Atelier", 125.00, 145.00, 48.00, "100% extra-fine Australian merino wool with natural thermal regulation and odor resistance.", "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=600", ["wool", "knitwear", "classic"], {"Material": "100% Merino Wool", "Care": "Hand wash or Dry Clean", "Fit": "Regular"}),
            ("Structured Heavyweight Cotton Overshirt", "fashion", "Nordic Fabric", 145.00, 160.00, 55.00, "Japanese selvedge twill overshirt detailed with matte horn buttons and dual utility pockets.", "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600", ["overshirt", "cotton", "casual"], {"Weight": "380 GSM", "Buttons": "Natural Horn", "Weave": "Twill"}),
            ("Tailored Linen Drawstring Trousers", "fashion", "Solstice", 110.00, 130.00, 42.00, "Relaxed yet refined European linen trousers with internal drawstring waistband.", "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600", ["linen", "trousers", "summer"], {"Fabric": "Pure French Linen", "Closure": "Drawstring & Zip", "Hem": "Tapered"}),
            ("Raw Indigo Relaxed Denim Jeans", "fashion", "Heritage Denim", 165.00, 185.00, 60.00, "14oz unwashed Japanese selvedge denim woven on vintage shuttle looms for lifelong aging.", "https://images.unsplash.com/photo-1542272604-780c96856592?w=600", ["denim", "selvedge", "heritage"], {"Weight": "14 oz", "Origin": "Kojima, Japan", "Cut": "Straight Relaxed"}),
            ("Waterproof Technical Commuter Parka", "fashion", "AeroTech", 280.00, 320.00, 110.00, "3-layer seam-sealed breathable shell with storm hood and thermal taped zips.", "https://images.unsplash.com/photo-1539533018447-63fcce667883?w=600", ["outerwear", "waterproof", "techwear"], {"Water Column": "20,000mm", "Breathability": "15,000g/m2", "Fit": "Articulated"}),
            ("Silk Cashmere Lightweight Scarf", "fashion", "Atelier", 95.00, 110.00, 34.00, "Delicate 70/30 silk-cashmere blend offering weightless thermal insulation.", "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=600", ["scarf", "cashmere", "luxury"], {"Composition": "70% Silk, 30% Cashmere", "Dimensions": "180x70cm"}),

            # Home & Living
            ("Hand-Poured Ceramic Pour-Over Dripper", "home-living", "Kanso Craft", 48.00, 58.00, 16.00, "Artisan stoneware dripper with spiral interior ribs for optimal coffee extraction dynamics.", "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600", ["coffee", "ceramic", "craft"], {"Material": "High-fire stoneware", "Capacity": "1-4 cups"}),
            ("Solid Walnut Floating Bedside Shelf", "home-living", "Nordic Wood", 135.00, 150.00, 48.00, "Sustainably harvested American black walnut finished in organic beeswax and plant oils.", "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?w=600", ["walnut", "furniture", "woodwork"], {"Wood": "American Black Walnut", "Mount": "Concealed steel bracket"}),
            ("Aroma Ultrasonic Stone Essential Diffuser", "home-living", "Vapour", 85.00, 95.00, 30.00, "Matte ceramic cover with whisper-quiet ultrasonic atomization and warm ambient illumination.", "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=600", ["diffuser", "wellness", "home"], {"Tank": "180ml", "Coverage": "400 sq ft", "Auto-off": "Yes"}),
            ("Belgian Waffle Linen Throw Blanket", "home-living", "Linen Studio", 140.00, 165.00, 52.00, "Pre-washed European flax linen woven into rich waffle texture for breathable all-season warmth.", "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600", ["textiles", "linen", "bedroom"], {"Size": "140x200cm", "Material": "100% Certified Flax Linen"}),
            ("Architectural Cast Concrete Table Lamp", "home-living", "Forma", 160.00, 180.00, 62.00, "Minimalist brutalist concrete base paired with hand-blown frosted glass sphere diffuser.", "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600", ["lamp", "concrete", "lighting"], {"Bulb": "G9 LED Included", "Cord": "Braided Fabric 2m"}),
            ("Stoneware Dinnerware 16-Piece Set", "home-living", "Kanso Craft", 220.00, 260.00, 85.00, "Stackable matte glaze stoneware dinner service handcrafted by master potters.", "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=600", ["dining", "tableware", "stoneware"], {"Pieces": "4 Dinner, 4 Salad, 4 Bowls, 4 Mugs"}),

            # Sports & Fitness
            ("Precision Smart Fitness Speed Rope", "sports-fitness", "Apex Athletic", 55.00, 65.00, 18.00, "Stainless ball bearings with Bluetooth cadence tracking and textured knurled aluminum grips.", "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600", ["fitness", "cardio", "smart"], {"Bearings": "Dual 360 Steel", "Battery": "USB-C rechargeable"}),
            ("Natural Cork & Tree Rubber Yoga Mat", "sports-fitness", "Prana Earth", 88.00, 99.00, 32.00, "Non-slip antibacterial organic cork top backed by dense biodegradable tree rubber base.", "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600", ["yoga", "wellness", "eco"], {"Thickness": "4.5mm", "Dimensions": "183x66cm", "Weight": "2.6kg"}),
            ("Adjustable Cast Iron Kettlebell 16-24kg", "sports-fitness", "IronForge", 175.00, 195.00, 72.00, "Quick-lock selector mechanism replacing 5 standalone kettlebells in one compact footprint.", "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600", ["strength", "iron", "homegym"], {"Weight Range": "16, 18, 20, 22, 24kg", "Finish": "Powder Coat"}),
            ("Double-Wall Insulated Steel Hydro Flask 1L", "sports-fitness", "Vanguard", 42.00, 48.00, 14.00, "Vacuum-insulated 18/8 food grade steel keeping liquids icy for 24 hours or piping hot for 12.", "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600", ["hydration", "flask", "insulated"], {"Capacity": "1000ml", "Steel": "18/8 Pro Grade", "BPA": "Free"}),
            ("Deep Tissue Percussion Recovery Gun", "sports-fitness", "AeroRecovery", 199.00, 239.00, 78.00, "Brushless motor delivering 14mm stall amplitude with ultra-quiet 42dB operating profile.", "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600", ["recovery", "therapy", "massage"], {"Amplitude": "14mm", "Speeds": "5 levels", "Heads": "6 Attachments"}),
            ("Trail Running Hydration Vest 8L", "sports-fitness", "Apex Athletic", 120.00, 135.00, 44.00, "Zero-bounce breathable ripstop mesh with dual 500ml soft flask quick-draw chest holsters.", "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=600", ["running", "trail", "hydration"], {"Capacity": "8 Liters", "Weight": "190g", "Reflective": "360 degrees"}),

            # Accessories
            ("Horween Leather Bifold Card Wallet", "accessories", "Tanner Goods", 75.00, 85.00, 24.00, "Hand-burnished full-grain Chromexcel leather stitched with waxed French linen thread.", "https://images.unsplash.com/photo-1627123424574-724758594e93?w=600", ["leather", "wallet", "edc"], {"Leather": "Horween Chromexcel", "Slots": "6 Cards + Cash", "Thickness": "8mm"}),
            ("Automatic Minimalist Field Watch", "accessories", "Vanguard", 385.00, 425.00, 160.00, "Sapphire crystal face housing a Japanese automatic 24-jewel movement with 100m water resistance.", "https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=600", ["watch", "horology", "sapphire"], {"Case": "38mm 316L Steel", "Movement": "Miyota 9015", "Crystal": "Sapphire"}),
            ("Ballistic Nylon Waterproof Daily Backpack", "accessories", "AeroTech", 185.00, 210.00, 70.00, "1680D Cordura ballistic nylon featuring magnetic Fidlock buckles and dedicated 16-inch laptop cocoon.", "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600", ["backpack", "travel", "edc"], {"Volume": "22L", "Fabric": "1680D Ballistic Cordura", "Hardware": "YKK AquaGuard"}),
            ("Titanium Polarized Navigator Sunglasses", "accessories", "Solstice Eyewear", 215.00, 245.00, 82.00, "Ultralight Japanese titanium frame fitted with anti-reflective polarized mineral glass lenses.", "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600", ["eyewear", "titanium", "sunglasses"], {"Frame": "100% Pure Titanium", "Weight": "16g", "UV": "UV400 Category 3"}),
            ("Waxed Canvas Weekend Duffel Bag", "accessories", "Heritage Goods", 195.00, 220.00, 75.00, "18oz dry-waxed canvas detailed with English bridle leather handles and solid antique brass rivets.", "https://images.unsplash.com/photo-1547949003-9792a18a2601?w=600", ["travel", "duffel", "heritage"], {"Capacity": "42 Liters", "Canvas": "18oz Waxed Twill", "Carry-on": "TSA Approved"}),
            ("Solid Brass Machined Rollerball Pen", "accessories", "Tanner Goods", 65.00, 75.00, 20.00, "Turned from a solid bar of untreated naval brass designed to develop a rich organic patina with use.", "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=600", ["stationery", "brass", "edc"], {"Length": "130mm", "Refill": "Schmidt 5888", "Weight": "55g"}),
        ]

        products = []
        for i, (name, cat_slug, brand, price, orig_price, cost, desc, img_url, tags, specs) in enumerate(raw_products, 1):
            prod = Product(
                name=name,
                slug=name.lower().replace(" ", "-").replace("—", "-").replace("'", "").replace("&", "and")[:80],
                sku=f"SKU-{cat_slug[:3].upper()}-{i:03d}",
                brand=brand,
                description=desc,
                short_description=desc[:120] + "...",
                price=Decimal(str(price)),
                original_price=Decimal(str(orig_price)),
                cost_price=Decimal(str(cost)),
                category_id=cat_objs[cat_slug].id,
                rating=0.0,
                review_count=0,
                is_active=True,
                is_featured=i in [1, 2, 7, 8, 13, 14, 19, 25],
                tags=tags,
                specifications=specs,
                meta_title=f"Shop {name} | Official Store",
                meta_description=desc[:150],
            )
            session.add(prod)
            products.append(prod)
        await session.flush()

        # Images & Inventory
        for i, prod in enumerate(products):
            img_url = raw_products[i][7]
            session.add(ProductImage(product_id=prod.id, url=img_url, alt_text=prod.name, is_primary=True, sort_order=0))

            qty = 4 if i in [0, 4] else random.randint(25, 85)
            session.add(Inventory(
                product_id=prod.id,
                quantity=qty,
                reserved_quantity=0,
                reorder_point=10,
                reorder_quantity=50,
                last_restocked_at=utcnow() - timedelta(days=random.randint(5, 45))
            ))
        await session.flush()

        print("Seeding orders...")
        inventory = {i.product_id: i for i in (await session.execute(select(Inventory))).scalars().all()}
        delivered = set()
        for j in range(1, 51):
            user = random.choice(customers)
            days_ago = random.randint(1, 85)
            order_date = utcnow() - timedelta(days=days_ago)
            lines = [(p, random.randint(1, 2)) for p in random.sample(products[5:], k=random.randint(1, 3))]
            subtotal = sum((p.price * q for p, q in lines), Decimal("0.00"))
            tax, shipping, total = totals(subtotal)
            if days_ago > 5:
                st = random.choice(["delivered", "delivered", "delivered", "shipped"])
            else:
                st = random.choice(["processing", "pending", "shipped"])
            method = "cod" if st == "pending" else "mock_card"
            paid = "pending" if method == "cod" else "paid"
            order = Order(
                order_number=f"ORD-DEMO-{j:04d}", user_id=user.id, status=st, subtotal=subtotal,
                tax_amount=tax, shipping_amount=shipping, total=total,
                shipping_address={**user.address, "full_name": user.full_name, "phone": user.phone},
                payment_method=method, payment_status=paid, created_at=order_date, updated_at=order_date,
            )
            session.add(order)
            await session.flush()
            session.add(Payment(order_id=order.id, amount=total, method=method, status=paid,
                                gateway_response="SIMULATED seed data. No money moved."))
            for p, q in lines:
                session.add(OrderItem(order_id=order.id, product_id=p.id, quantity=q, unit_price=p.price,
                                      total_price=p.price * q, product_name=p.name, product_sku=p.sku))
                if st in ("pending", "processing"):
                    inventory[p.id].reserved_quantity += q
                if st == "delivered":
                    delivered.add((user.id, p.id))

        print("Seeding Reviews...")
        review_templates = [
            (5, "Exceptional quality and finish", "Exceeded my highest expectations. The build tolerances and materials feel like they should cost twice as much."),
            (5, "Well designed, fast delivery", "Arrived in protective packaging 2 days after order. Fits seamlessly into my routine and does exactly what is promised."),
            (4, "Very solid purchase", "Great overall utility. Only slight nitpick is the manual could be slightly clearer, but the hardware itself is 10/10."),
            (5, "Would definitely buy again", "Top notch craftsmanship. Have recommended this to multiple colleagues already."),
            (4, "Beautiful aesthetics", "Clean lines, tactile satisfaction, and great customer care when I asked questions about maintenance."),
            (3, "Decent, average utility", "Good product, though wait times for restock were a bit long. Functional and serves its intended purpose."),
            (2, "Instructions need work", "The build quality is fine but the manual is hard to follow. It should include clearer setup diagrams."),
        ]
        for prod in products:
            ratings = []
            for u in random.sample(customers, k=random.randint(2, 4)):
                rating, title, body = random.choice(review_templates)
                ratings.append(rating)
                session.add(Review(
                    product_id=prod.id, user_id=u.id, rating=rating, title=title, body=body,
                    is_verified_purchase=(u.id, prod.id) in delivered, is_approved=True,
                    created_at=utcnow() - timedelta(days=random.randint(2, 60)),
                ))
            prod.rating = round(sum(ratings) / len(ratings), 2)
            prod.review_count = len(ratings)

        print("Seeding fictional sample competitor data...")
        c1 = Competitor(name="Apex Retail Global (fictional)", website_url="https://apexretail.example.com",
                        description="Invented sample competitor for demonstrations.")
        c2 = Competitor(name="Nordic Living Goods (fictional)", website_url="https://nordicliving.example.com",
                        description="Invented sample competitor for demonstrations.")
        session.add_all([c1, c2])
        await session.flush()
        for i in range(4):
            prod = products[i]
            for competitor, factor in ((c1, "1.10"), (c2, "1.04")):
                session.add(CompetitorProduct(
                    competitor_id=competitor.id, our_product_id=prod.id, name=f"Comparable to {prod.name}"[:255],
                    price=(prod.price * Decimal(factor)).quantize(Decimal("0.01")),
                    data_source="Fictional demo seed data", last_updated=utcnow(),
                ))
        await session.commit()

        # One real run of the pricing agent so the approval queue is not empty
        if settings.is_demo_mode:
            await intelligence.pricing(session, products[0].id, admin)
    await async_engine.dispose()
    print("Demo data loaded.")


async def has_data() -> bool:
    async with AsyncSessionLocal() as session:
        found = (await session.execute(select(User.id).limit(1))).first() is not None
    await async_engine.dispose()
    return found


async def drop_everything():
    async with async_engine.begin() as conn:
        meta = MetaData()
        await conn.run_sync(meta.reflect)
        await conn.run_sync(meta.drop_all)  # includes alembic_version
    await async_engine.dispose()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--reset", action="store_true")
    parser.add_argument("--if-empty", action="store_true")
    args = parser.parse_args()

    if settings.is_production and (args.reset or not (
            settings.SEED_ADMIN_PASSWORD != "admin123" and settings.SEED_CUSTOMER_PASSWORD != "password123")):
        sys.exit("Refusing: in production, --reset is disabled and seed passwords must be changed.")
    if args.reset:
        asyncio.run(drop_everything())
    command.upgrade(Config(str(Path(__file__).with_name("alembic.ini"))), "head")
    if asyncio.run(has_data()):
        if args.if_empty:
            print("Data already present; nothing to do.")
            return
        sys.exit("The database already has data. Use --reset to delete it and reseed.")
    asyncio.run(seed())


if __name__ == "__main__":
    main()
