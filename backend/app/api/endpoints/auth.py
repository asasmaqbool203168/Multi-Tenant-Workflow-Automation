import os
from datetime import datetime, timedelta, timezone
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.core import security
from app.core.config import settings
from app.db.models import User, UserRole
from app.schemas.user import Token, UserCreate, UserOut, UserLogin
from app.services.stripe_service import stripe_service

router = APIRouter()

@router.post("/signup", response_model=Token)
def signup(user_in: UserCreate, db: Session = Depends(deps.get_db)) -> Any:
    """
    Register a new user (email, username, password)
    """
    # Check if email exists
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )
    
    # Check if username exists
    user_by_username = db.query(User).filter(User.username == user_in.username).first()
    if user_by_username:
        raise HTTPException(
            status_code=400,
            detail="The username is already taken.",
        )
    
    new_user = User(
        email=user_in.email,
        username=user_in.username,
        hashed_password=security.get_password_hash(user_in.password),
        role=UserRole.USER, # Default role
        is_active=True,
        subscription_plan="none",
        subscription_status="none",
        trial_credits=0,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    print(f"NEW SIGNUP: {new_user.email} (Username: {new_user.username})")

    # Create Stripe Customer stub
    stripe_customer_id = stripe_service.create_customer(new_user)
    if stripe_customer_id:
        new_user.stripe_customer_id = stripe_customer_id
        db.add(new_user)
        db.commit()
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            new_user.id, expires_delta=access_token_expires
        ),
        "token_type": "bearer",
        "full_name": new_user.full_name,
        "picture_url": new_user.picture_url,
        "role": new_user.role,
    }

@router.post("/login", response_model=Token)
def login_access_token(
    user_in: UserLogin, db: Session = Depends(deps.get_db)
) -> Any:
    """
    Login user (email, password)
    """
    user = db.query(User).filter(User.email == user_in.email).first()
    if not user or not security.verify_password(user_in.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    elif not user.is_active:
        raise HTTPException(status_code=403, detail="account_suspended")
    
    # Update last login and activity
    user.last_login = datetime.now(timezone.utc)
    user.last_active_at = datetime.now(timezone.utc)
    db.add(user)
    db.commit()
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            user.id, expires_delta=access_token_expires
        ),
        "token_type": "bearer",
        "full_name": user.full_name,
        "picture_url": user.picture_url,
        "role": user.role,
    }

@router.get("/me", response_model=UserOut)
def read_user_me(
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Get current user profile
    """
    return current_user
