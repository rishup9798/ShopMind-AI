import uuid
from datetime import datetime, timezone
from typing import Optional
from decimal import Decimal
from sqlalchemy import String, Numeric, Float, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid
from app.core.database import Base, UTCDateTime


def utcnow():
    return datetime.now(timezone.utc)


class PricingRecommendation(Base):
    __tablename__ = "pricing_recommendations"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    current_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    recommended_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    minimum_safe_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    estimated_margin: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    competitor_price_min: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    competitor_price_max: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    reasoning: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    confidence: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="pending", nullable=False)
    approval_request_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("approval_requests.id"), nullable=True
    )
    generated_by: Mapped[str] = mapped_column(String(100), default="pricing_agent", nullable=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow, nullable=False)

    product: Mapped["Product"] = relationship("Product", lazy="select")
    approval_request: Mapped[Optional["ApprovalRequest"]] = relationship("ApprovalRequest", lazy="select")
