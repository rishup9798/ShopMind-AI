from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional
import uuid
from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.user import User
from app.models.agent import AgentExecution, AgentResult
from app.schemas.agent import AgentExecutionResponse, AgentExecutionWithResults, AgentResultResponse

router = APIRouter()


@router.get("", response_model=List[AgentExecutionResponse])
@router.get("/executions", response_model=List[AgentExecutionResponse])
async def list_agent_executions(
    agent_name: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    query = select(AgentExecution)
    if agent_name:
        query = query.where(AgentExecution.agent_name == agent_name)
    if status_filter:
        query = query.where(AgentExecution.status == status_filter)
    result = await db.execute(query.order_by(desc(AgentExecution.created_at)).limit(50))
    return result.scalars().all()


@router.get("/executions/{id}", response_model=AgentExecutionWithResults)
async def get_agent_execution(
    id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    execution = await db.get(AgentExecution, id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")

    results_res = await db.execute(
        select(AgentResult).where(AgentResult.execution_id == id)
    )
    results = results_res.scalars().all()

    exec_dict = {
        "id": execution.id,
        "agent_name": execution.agent_name,
        "task_type": execution.task_type,
        "status": execution.status,
        "execution_mode": execution.execution_mode,
        "model_name": execution.model_name,
        "input_data": execution.input_data,
        "started_at": execution.started_at,
        "completed_at": execution.completed_at,
        "error_message": execution.error_message,
        "tokens_used": execution.tokens_used,
        "created_at": execution.created_at,
        "results": results
    }
    return exec_dict
