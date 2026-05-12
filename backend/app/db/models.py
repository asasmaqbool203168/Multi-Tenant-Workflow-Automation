import enum
from datetime import datetime
from typing import Optional
from sqlalchemy import Column, Integer, String, Boolean, Enum, DateTime, ForeignKey, Float, Text, Table
from sqlalchemy.orm import relationship
from app.db.session import Base

class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    USER = "USER"
    MANAGER = "MANAGER"
    FINANCE = "FINANCE"

class WorkflowState(str, enum.Enum):
    PENDING = "PENDING"
    IN_REVIEW = "IN_REVIEW"
    AI_PROCESSING = "AI_PROCESSING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    COMPLETED = "COMPLETED"

class RequestType(str, enum.Enum):
    PURCHASE = "Purchase"
    LEAVE = "Leave"
    OTHER = "Other"

class UrgencyLevel(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


# Association table for many-to-many relationship
user_workflow_assignments = Table(
    "user_workflow_assignments",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id"), primary_key=True),
    Column("workflow_id", Integer, ForeignKey("workflow_definitions.id"), primary_key=True)
)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String)
    birth_year = Column(Integer, nullable=True)
    is_healthcare_professional = Column(Boolean, default=False)
    picture_url = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    role = Column(Enum(UserRole), default=UserRole.USER)
    
    # New fields from user request
    is_superuser = Column(Boolean, default=False)
    is_lead_clinical_educator = Column(Boolean, default=False)
    subscription_plan = Column(String, default="none")
    subscription_status = Column(String, default="none")
    trial_credits = Column(Integer, default=0)
    purchased_credits = Column(Integer, default=0)
    credits_balance = Column(Integer, default=0)
    current_period_end = Column(DateTime, nullable=True)
    stripe_customer_id = Column(String, nullable=True)
    
    # Password reset
    reset_password_token = Column(String, nullable=True)
    reset_password_token_expires = Column(DateTime, nullable=True)
    
    # Activity tracking
    last_login = Column(DateTime, nullable=True)
    last_active_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Workflow Assignment (Many-to-Many)
    assigned_workflows = relationship("WorkflowDefinition", secondary=user_workflow_assignments, back_populates="assigned_users")

    @property
    def assigned_workflow_ids(self):
        return [w.id for w in self.assigned_workflows]

class WorkflowDefinition(Base):
    __tablename__ = "workflow_definitions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    # steps stores the workflow logic in JSON format (e.g., node list and connections)
    # Format: [{"id": "1", "type": "trigger", "config": {...}}, {"id": "2", "type": "ai_analysis", "config": {...}}]
    steps = Column(Text, nullable=False, default="[]") 
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    assigned_users = relationship("User", secondary=user_workflow_assignments, back_populates="assigned_workflows")

class WorkflowRequest(Base):
    __tablename__ = "workflow_requests"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    request_type = Column(Enum(RequestType), default=RequestType.OTHER)
    amount = Column(Float, nullable=True)
    status = Column(Enum(WorkflowState), default=WorkflowState.PENDING)
    
    # AI Analysis Fields
    urgency = Column(Enum(UrgencyLevel), nullable=True)
    risk_score = Column(Integer, nullable=True) # 0 to 100
    ai_summary = Column(Text, nullable=True)
    ai_suggestion = Column(String, nullable=True) # "Approve" or "Reject"
    anomaly_flag = Column(Boolean, default=False)
    task_results = Column(Text, nullable=True) # Results of automated actions (e.g. Google Search)
    
    # Ownership and Assignment
    employee_id = Column(Integer, ForeignKey("users.id"))
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    workflow_id = Column(Integer, ForeignKey("workflow_definitions.id"), nullable=True)
    
    employee = relationship("User", foreign_keys=[employee_id])
    manager = relationship("User", foreign_keys=[manager_id])
    workflow = relationship("WorkflowDefinition")
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

