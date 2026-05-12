import json
import sys
import os

# Add the parent directory to sys.path to allow importing from 'app'
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.db.session import SessionLocal
from app.db import models

def seed_workflow():
    db = SessionLocal()
    
    # Check if a workflow already exists
    existing = db.query(models.WorkflowDefinition).filter(models.WorkflowDefinition.name == "Standard Approval").first()
    if existing:
        print("Workflow 'Standard Approval' already exists.")
        return

    steps = [
        {
            "id": "node_1",
            "type": "ai_analysis",
            "config": {},
            "next": "node_2"
        },
        {
            "id": "node_2",
            "type": "condition",
            "config": {
                "field": "risk_score",
                "operator": "lt",
                "value": 30,
                "true_next": "node_3",
                "false_next": "node_4"
            }
        },
        {
            "id": "node_3",
            "type": "update_status",
            "config": { "status": "COMPLETED" },
            "next": None
        },
        {
            "id": "node_4",
            "type": "update_status",
            "config": { "status": "PENDING" },
            "next": "node_5"
        },
        {
            "id": "node_5",
            "type": "assign_manager",
            "config": { "manager_id": 1 }, # Assuming admin/first user is ID 1
            "next": None
        }
    ]

    new_workflow = models.WorkflowDefinition(
        name="Standard Approval",
        description="Standard AI-assisted approval workflow",
        steps=json.dumps(steps),
        is_active=True
    )
    
    db.add(new_workflow)
    db.commit()
    print("Standard Workflow seeded successfully!")
    db.close()

if __name__ == "__main__":
    seed_workflow()
