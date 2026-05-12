from typing import Optional, List
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from app.db.models import WorkflowState, RequestType, UrgencyLevel

class WorkflowRequestBase(BaseModel):
    title: str
    description: Optional[str] = None
    request_type: RequestType = RequestType.OTHER
    amount: Optional[float] = None

class WorkflowRequestCreate(WorkflowRequestBase):
    workflow_id: Optional[int] = None

class WorkflowRequestUpdate(BaseModel):
    status: Optional[WorkflowState] = None
    manager_id: Optional[int] = None
    urgency: Optional[UrgencyLevel] = None
    risk_score: Optional[int] = None
    ai_summary: Optional[str] = None
    ai_suggestion: Optional[str] = None
    anomaly_flag: Optional[bool] = None

class WorkflowRequestResponse(WorkflowRequestBase):
    id: int
    status: WorkflowState
    employee_id: int
    manager_id: Optional[int] = None
    workflow_id: Optional[int] = None
    urgency: Optional[UrgencyLevel] = None
    risk_score: Optional[int] = None
    ai_summary: Optional[str] = None
    ai_suggestion: Optional[str] = None
    anomaly_flag: bool
    task_results: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class WorkflowReview(BaseModel):
    decision: str # "APPROVE" or "REJECT"
    comment: Optional[str] = None

# Workflow Definition Schemas
class WorkflowDefinitionBase(BaseModel):
    name: str
    description: Optional[str] = None
    steps: str # JSON string of steps
    is_active: bool = True

class WorkflowDefinitionCreate(WorkflowDefinitionBase):
    pass

class WorkflowDefinitionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    steps: Optional[str] = None
    is_active: Optional[bool] = None

class WorkflowDefinitionResponse(WorkflowDefinitionBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
