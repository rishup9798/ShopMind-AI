import uuid
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import String, JSON, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid
from app.core.database import Base, UTCDateTime


def utcnow():
    return datetime.now(timezone.utc)


class MarketingCampaign(Base):
    __tablename__ = "marketing_campaigns"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    objective: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    target_audience: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    product_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("products.id"), nullable=True, index=True
    )
    campaign_copy: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    social_caption: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    email_subject: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    email_body: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    suggested_channels: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    success_metrics: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="draft", nullable=False)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("users.id"), nullable=True
    )
    approval_request_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid, ForeignKey("approval_requests.id"), nullable=True
    )
    scheduled_at: Mapped[Optional[datetime]] = mapped_column(UTCDateTime, nullable=True)
    published_at: Mapped[Optional[datetime]] = mapped_column(UTCDateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow, nullable=False)

    product: Mapped[Optional["Product"]] = relationship("Product", lazy="select")
    creator: Mapped[Optional["User"]] = relationship("User", lazy="select")
    approval_request: Mapped[Optional["ApprovalRequest"]] = relationship("ApprovalRequest", lazy="select")
