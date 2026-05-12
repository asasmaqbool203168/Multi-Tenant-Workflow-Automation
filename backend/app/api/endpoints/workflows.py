from typing import List, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.api import deps
from app.db import models
from app.schemas import workflow as workflow_schema
from app.workflow_engine import WorkflowEngine

router = APIRouter()

# --- Workflow Definitions (Admin Only) ---

@router.post("/definitions", response_model=workflow_schema.WorkflowDefinitionResponse)
def create_workflow_definition(
    *,
    db: Session = Depends(deps.get_db),
    definition_in: workflow_schema.WorkflowDefinitionCreate,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Create a new workflow definition.
    """
    if current_user.role != models.UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can create workflow definitions")
    
    db_obj = models.WorkflowDefinition(**definition_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj

@router.get("/definitions", response_model=List[workflow_schema.WorkflowDefinitionResponse])
def read_workflow_definitions(
    db: Session = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieve workflow definitions.
    """
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    return db.query(models.WorkflowDefinition).filter(models.WorkflowDefinition.is_active == True).offset(skip).limit(limit).all()

@router.delete("/definitions/{id}")
def delete_workflow_definition(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Delete a workflow definition.
    """
    if current_user.role != models.UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can delete workflow definitions")
    
    db_obj = db.query(models.WorkflowDefinition).filter(models.WorkflowDefinition.id == id).first()
    if not db_obj:
        raise HTTPException(status_code=404, detail="Workflow definition not found")
    
    # Clear old single-assignment column in users table (backward compatibility)
    db.execute(text("UPDATE users SET assigned_workflow_id = NULL WHERE assigned_workflow_id = :id"), {"id": id})
    
    # Clear many-to-many associations first
    db.execute(models.user_workflow_assignments.delete().where(models.user_workflow_assignments.c.workflow_id == id))
    
    # Nullify workflow_id in existing requests so we can delete the definition
    db.query(models.WorkflowRequest).filter(models.WorkflowRequest.workflow_id == id).update({"workflow_id": None})
    
    db.delete(db_obj)
    db.commit()
    return {"message": "Workflow template and its associations have been successfully removed."}

@router.get("/assigned", response_model=List[workflow_schema.WorkflowDefinitionResponse])
def get_assigned_workflows(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Get all workflows assigned to the current user.
    """
    return [w for w in current_user.assigned_workflows if w.is_active]

# --- Workflow Requests ---

@router.post("/", response_model=workflow_schema.WorkflowRequestResponse)
def create_workflow_request(
    *,
    db: Session = Depends(deps.get_db),
    request_in: workflow_schema.WorkflowRequestCreate,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Create new workflow request and trigger automation.
    """
    # Use provided workflow_id or fallback to a default active one
    workflow_id = request_in.workflow_id
    if not workflow_id:
        active_workflow = db.query(models.WorkflowDefinition).filter(models.WorkflowDefinition.is_active == True).first()
        workflow_id = active_workflow.id if active_workflow else None
    
    # Ensure the user is actually assigned to this workflow (security check)
    # Skip check for admins
    if current_user.role != models.UserRole.ADMIN and workflow_id:
        is_assigned = any(w.id == workflow_id for w in current_user.assigned_workflows)
        if not is_assigned:
            raise HTTPException(status_code=403, detail="You are not assigned to this workflow")

    workflow_request = models.WorkflowRequest(
        title=request_in.title,
        description=request_in.description,
        request_type=request_in.request_type,
        amount=request_in.amount,
        employee_id=current_user.id,
        status=models.WorkflowState.PENDING,
        workflow_id=workflow_id
    )
    db.add(workflow_request)
    db.commit()
    db.refresh(workflow_request)
    
    # Trigger Workflow Engine if a workflow is assigned
    if workflow_request.workflow_id:
        engine = WorkflowEngine(db)
        engine.execute_workflow(workflow_request.id)
    
    return workflow_request

@router.get("/", response_model=List[workflow_schema.WorkflowRequestResponse])
def read_workflow_requests(
    db: Session = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieve workflow requests.
    """
    if current_user.role == models.UserRole.ADMIN:
        requests = db.query(models.WorkflowRequest).offset(skip).limit(limit).all()
    elif current_user.role == models.UserRole.MANAGER:
        requests = db.query(models.WorkflowRequest).offset(skip).limit(limit).all()
    else:
        requests = db.query(models.WorkflowRequest).filter(
            (models.WorkflowRequest.employee_id == current_user.id) |
            (models.WorkflowRequest.manager_id == current_user.id)
        ).offset(skip).limit(limit).all()
    return requests

@router.get("/{id}", response_model=workflow_schema.WorkflowRequestResponse)
def read_workflow_request(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    current_user: models.User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Get workflow request by ID.
    """
    workflow_request = db.query(models.WorkflowRequest).filter(models.WorkflowRequest.id == id).first()
    if not workflow_request:
        raise HTTPException(status_code=404, detail="Request not found")
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.MANAGER] and \
       workflow_request.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    return workflow_request


