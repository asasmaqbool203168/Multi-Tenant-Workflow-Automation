from sqlalchemy import create_engine, text
from app.core.config import settings
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

def run_migration():
    with engine.connect() as conn:
        print("Checking for missing table: user_workflow_assignments...")
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS user_workflow_assignments (
                user_id INTEGER REFERENCES users(id),
                workflow_id INTEGER REFERENCES workflow_definitions(id),
                PRIMARY KEY (user_id, workflow_id)
            )
        """))
        print("Table 'user_workflow_assignments' checked/created.")

        print("Checking for old 'assigned_workflow_id' in users table...")
        try:
            conn.execute(text("UPDATE users SET assigned_workflow_id = NULL"))
            print("Nullified old assigned_workflow_id values.")
        except Exception as e:
            print(f"Note: Could not nullify old column (it might already be removed): {e}")

        print("Checking for missing column: task_results in workflow_requests...")
        try:
            conn.execute(text("ALTER TABLE workflow_requests ADD COLUMN task_results TEXT"))
            print("Column 'task_results' added.")
        except Exception as e:
            print(f"Note: Could not add 'task_results' (it might already exist): {e}")
        
        conn.commit()

if __name__ == "__main__":
    run_migration()
