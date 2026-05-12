from app.db.session import engine, Base
from app.db import models
from sqlalchemy import text

def recreate_db():
    print("Dropping all tables with CASCADE...")
    with engine.connect() as conn:
        conn.execute(text("DROP TABLE IF EXISTS ai_analyses CASCADE"))
        conn.execute(text("DROP TABLE IF EXISTS workflow_requests CASCADE"))
        conn.execute(text("DROP TABLE IF EXISTS users CASCADE"))
        conn.commit()
    
    print("Creating all tables...")
    Base.metadata.create_all(bind=engine)
    print("Database tables recreated successfully!")

if __name__ == "__main__":
    recreate_db()
