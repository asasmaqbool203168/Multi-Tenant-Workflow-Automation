from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.db import models
from app.schemas import workflow as workflow_schema

router = APIRouter()

@router.get("/workflows", response_model=list[workflow_schema.WorkflowRequestResponse])
def get_manager_workflows(
    *,
    db: Session = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieve workflow requests for managers.
    """
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    # Managers see all pending requests or those assigned to them
    return db.query(models.WorkflowRequest).order_by(models.WorkflowRequest.created_at.desc()).offset(skip).limit(limit).all()

@router.patch("/workflows/{id}/review", response_model=workflow_schema.WorkflowRequestResponse)
def review_workflow_request(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    review_in: workflow_schema.WorkflowReview,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Manager review of workflow request.
    """
    workflow_request = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.id == id).first()
    if not workflow_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Allow review if user is Admin, Manager, OR the specifically assigned manager
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER] and \
       workflow_request.manager_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only assigned reviewers or managers can review requests")
    
    workflow_request.manager_id = current_user.id
    
    if review_in.decision == "APPROVE":
        if workflow_request.amount and workflow_request.amount > 5000:
            workflow_request.status = models.WorkflowState.APPROVED
        else:
            workflow_request.status = models.WorkflowState.COMPLETED
    else:
        workflow_request.status = models.WorkflowState.REJECTED
        
    db.commit()
    db.refresh(workflow_request)
    return workflow_request

@router.post("/workflows/{id}/reassign", response_model=workflow_schema.WorkflowRequestResponse)
def reassign_workflow_request(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    new_manager_id: int,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Reassign workflow request to another user.
    """
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    workflow_request = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.id == id).first()
    if not workflow_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Verify the new manager exists
    new_manager = db.query(models.User).filter(models.User.id == new_manager_id).first()
    if not new_manager or not new_manager.is_active:
        raise HTTPException(status_code=400, detail="Target user is not a valid active user")

    workflow_request.manager_id = new_manager_id
    db.commit()
    db.refresh(workflow_request)
    return workflow_request

@router.post("/assign-workflow/{user_id}/{workflow_id}")
def assign_workflow_to_user(
    *,
    db: Session = Depends(deps.get_db),
    user_id: int,
    workflow_id: int,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Manager assigns a specific workflow definition to a user.
    """
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    workflow = db.query(models.WorkflowDefinition).filter(models.WorkflowDefinition.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow definition not found")
        
    if workflow not in user.assigned_workflows:
        user.assigned_workflows.append(workflow)
    db.commit()
    return {"message": f"Workflow '{workflow.name}' assigned to user '{user.email}'"}

@router.post("/unassign-workflow/{user_id}/{workflow_id}")
def unassign_workflow_from_user(
    *,
    db: Session = Depends(deps.get_db),
    user_id: int,
    workflow_id: int,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Manager unassigns a specific workflow definition from a user.
    """
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    workflow = db.query(models.WorkflowDefinition).filter(models.WorkflowDefinition.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow definition not found")
        
    if workflow in user.assigned_workflows:
        user.assigned_workflows.remove(workflow)
    db.commit()
    return {"message": f"Workflow '{workflow.name}' unassigned from user '{user.email}'"}

@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Get high-level statistics for the dashboard.
    """
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    total_users = db.query(models.User).count()
    total_workflows = db.query(models.WorkflowDefinition).filter(models.WorkflowDefinition.is_active == True).count()
    total_requests = db.query(models.WorkflowRequest).count()
    pending_requests = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.status == models.WorkflowState.PENDING).count()
    completed_requests = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.status == models.WorkflowState.COMPLETED).count()
    approved_requests = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.status == models.WorkflowState.APPROVED).count()
    
    # Calculate success rate
    success_rate = 0
    if total_requests > 0:
        success_rate = round(((approved_requests + completed_requests) / total_requests) * 100, 1)

    return {
        "total_users": total_users,
        "total_workflows": total_workflows,
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "approved_requests": approved_requests,
        "completed_requests": completed_requests,
        "success_rate": success_rate
    }
