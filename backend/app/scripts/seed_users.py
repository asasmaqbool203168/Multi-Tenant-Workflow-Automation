import sys
import os

# Add the parent directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.db.session import SessionLocal
from app.db import models
from app.core import security

def seed_users():
    db = SessionLocal()
    
    users_to_create = [
        {
            "email": "admin@example.com",
            "username": "admin",
            "password": "admin123",
            "role": models.UserRole.ADMIN,
            "full_name": "System Administrator"
        },
        {
            "email": "manager@example.com",
            "username": "manager",
            "password": "manager123",
            "role": models.UserRole.MANAGER,
            "full_name": "Department Manager"
        },
        {
            "email": "user@example.com",
            "username": "user",
            "password": "user123",
            "role": models.UserRole.USER,
            "full_name": "Regular Employee"
        }
    ]

    for user_data in users_to_create:
        existing = db.query(models.User).filter(models.User.email == user_data["email"]).first()
        if existing:
            print(f"User {user_data['email']} already exists.")
            continue
        
        new_user = models.User(
            email=user_data["email"],
            username=user_data["username"],
            hashed_password=security.get_password_hash(user_data["password"]),
            role=user_data["role"],
            full_name=user_data["full_name"],
            is_active=True
        )
        db.add(new_user)
        print(f"Created {user_data['role']} user: {user_data['email']}")

    db.commit()
    print("Users seeded successfully!")
    db.close()

if __name__ == "__main__":
    seed_users()
