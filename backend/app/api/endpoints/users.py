from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.db.models import User, UserRole
from app.schemas.user import UserOut

router = APIRouter()

@router.get("/me", response_model=UserOut)
def read_user_me(
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Get current user.
    """
    return current_user

@router.get("/", response_model=List[UserOut])
def read_users(
    db: Session = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(deps.RoleChecker([UserRole.ADMIN, UserRole.MANAGER])),
) -> Any:
    """
    Retrieve users. (Admin and Manager only)
    """
    users = db.query(User).offset(skip).limit(limit).all()
    return users

@router.get("/admin-only")
def admin_only_route(
    current_user: User = Depends(deps.RoleChecker([UserRole.ADMIN])),
) -> Any:
    """
    Route accessible only by Admins.
    """
    return {"message": "Welcome Admin!"}
