from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import uuid


class AgentExecutionResponse(BaseModel):
    id: uuid.UUID
    agent_name: str
    task_type: str
    status: str
    execution_mode: str = "demo"
    model_name: Optional[str] = None
    input_data: Optional[dict] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    tokens_used: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AgentResultResponse(BaseModel):
    id: uuid.UUID
    execution_id: uuid.UUID
    result_type: str
    result_data: Optional[dict] = None
    related_product_id: Optional[uuid.UUID] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AgentExecutionWithResults(AgentExecutionResponse):
    results: List[AgentResultResponse] = []
