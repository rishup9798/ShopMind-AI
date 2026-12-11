from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

import app.models  # noqa: F401  (register all models)
from app.api.v1.router import router as api_v1_router
from app.core.config import settings
from app.core.database import get_db

app = FastAPI(
    title="ShopMind AI API",
    description="Commerce and retail operations demo with six AI agents. Payments are simulated.",
    version="1.1.0",
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,  # auth uses the Authorization header, not cookies
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
)


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    # A single readable string, so the UI can show it directly
    parts = []
    for err in exc.errors():
        field = ".".join(str(x) for x in err["loc"] if x not in ("body", "query", "path"))
        parts.append(f"{field}: {err['msg']}" if field else err["msg"])
    return JSONResponse(status_code=422, content={"detail": "; ".join(parts)})


@app.exception_handler(IntegrityError)
async def integrity_error(_: Request, __: IntegrityError):
    return JSONResponse(status_code=409, content={"detail": "That conflicts with an existing record."})


app.include_router(api_v1_router, prefix="/api/v1")


@app.get("/health", tags=["Health"])
async def health_check(db: AsyncSession = Depends(get_db)):
    try:
        await db.execute(text("SELECT 1 FROM users LIMIT 1"))
        database = "connected"
    except Exception:
        database = "unavailable or not migrated"
    return JSONResponse(
        status_code=200 if database == "connected" else 503,
        content={
            "status": "online" if database == "connected" else "degraded",
            "platform": "ShopMind AI",
            "demo_mode": settings.is_demo_mode,
            "database": database,
            "database_driver": settings.DATABASE_URL.split("://")[0],
        },
    )


@app.get("/api/v1/meta", tags=["Meta"])
async def meta():
    """Public, non-secret runtime facts the UI uses for labelling."""
    return {
        "ai_mode": "demo" if settings.is_demo_mode else "llm",
        "llm_model": None if settings.is_demo_mode else settings.LLM_MODEL,
        "payments": "simulated",
        "demo_logins": settings.show_demo_logins,
        "database_driver": settings.DATABASE_URL.split("://")[0],
        "tax_rate": float(settings.TAX_RATE),
        "free_shipping_over": float(settings.FREE_SHIPPING_OVER),
        "shipping_fee": float(settings.SHIPPING_FEE),
    }


@app.get("/", tags=["Root"])
async def root():
    return {"message": "ShopMind AI API", "docs": "/docs"}
