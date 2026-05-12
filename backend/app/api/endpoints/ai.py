from typing import Any, Dict
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.db import models
from app.services.ai_engine import ai_engine
from app.schemas import workflow as workflow_schema

router = APIRouter()

@router.post("/workflows/{id}/analyze", response_model=workflow_schema.WorkflowRequestResponse)
def manually_trigger_ai_analysis(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Manually trigger the AI Engine to analyze a workflow request.
    This exposes the AI Engine as a standalone endpoint.
    """
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Only managers/admins can manually trigger AI analysis")
        
    workflow_request = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.id == id).first()
    if not workflow_request:
        raise HTTPException(status_code=404, detail="Request not found")
        
    workflow_request.status = models.WorkflowState.AI_PROCESSING
    db.commit()
    
    analysis_results = ai_engine.analyze_request(workflow_request)
    for key, value in analysis_results.items():
        setattr(workflow_request, key, value)
    
    # AI-BASED AUTOMATION: Trigger automatic decision if AI is confident and risk is low
    if analysis_results.get("ai_suggestion") == "Approve" and \
       analysis_results.get("risk_score", 100) < 30 and \
       (workflow_request.amount is None or workflow_request.amount < 1000):
        workflow_request.status = models.WorkflowState.COMPLETED
    else:
        workflow_request.status = models.WorkflowState.PENDING
    
    db.commit()
    db.refresh(workflow_request)
    
    return workflow_request
