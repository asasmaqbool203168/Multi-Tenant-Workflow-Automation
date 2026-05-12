from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, EmailStr
from app.db.models import UserRole

class UserBase(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = True
    role: Optional[UserRole] = UserRole.USER

class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    picture_url: Optional[str] = None
    password: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: Optional[str] = None
    picture_url: Optional[str] = None
    subscription_plan: Optional[str] = "free"
    credits_balance: Optional[int] = 0
    is_superuser: bool = False
    is_lead_clinical_educator: bool = False
    subscription_status: Optional[str] = "none"
    trial_credits: Optional[int] = 0
    purchased_credits: Optional[int] = 0
    current_period_end: Optional[datetime] = None
    created_at: Any
    role: UserRole
    is_active: bool
    assigned_workflow_ids: list[int] = []

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    full_name: Optional[str] = None
    picture_url: Optional[str] = None
    role: Optional[UserRole] = None

class TokenPayload(BaseModel):
    sub: Optional[int] = None

class GoogleLoginRequest(BaseModel):
    token: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str
