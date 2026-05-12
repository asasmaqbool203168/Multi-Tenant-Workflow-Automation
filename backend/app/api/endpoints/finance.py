from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.db import models
from app.schemas import workflow as workflow_schema

router = APIRouter()

@router.patch("/workflows/{id}/finance", response_model=workflow_schema.WorkflowRequestResponse)
def finance_review_workflow_request(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    review_in: workflow_schema.WorkflowReview,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Finance review of workflow request.
    """
    if current_user.role != models.UserRole.FINANCE and current_user.role != models.UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only finance/admin can perform this review")
    
    workflow_request = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.id == id).first()
    if not workflow_request:
        raise HTTPException(status_code=404, detail="Request not found")
        
    if workflow_request.status != models.WorkflowState.APPROVED:
        raise HTTPException(status_code=400, detail="Request must be Manager Approved first")
    
    if review_in.decision == "APPROVE":
        workflow_request.status = models.WorkflowState.COMPLETED
    else:
        workflow_request.status = models.WorkflowState.REJECTED
        
    db.commit()
    db.refresh(workflow_request)
    return workflow_request
