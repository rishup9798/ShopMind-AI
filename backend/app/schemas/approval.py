from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid


class ApprovalRequestResponse(BaseModel):
    id: uuid.UUID
    request_type: str
    status: str
    title: str
    description: Optional[str] = None
    proposed_data: Optional[dict] = None
    previous_data: Optional[dict] = None
    related_entity_id: Optional[str] = None
    related_entity_type: Optional[str] = None
    submitted_by: Optional[uuid.UUID] = None
    reviewed_by: Optional[uuid.UUID] = None
    reviewer_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ApprovalAction(BaseModel):
    notes: Optional[str] = Field(None, max_length=2000)


class ApprovalEdit(BaseModel):
    proposed_data: dict
