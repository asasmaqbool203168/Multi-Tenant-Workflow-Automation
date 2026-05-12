import os
from fastapi import FastAPI, Depends, Request
from fastapi.responses import HTMLResponse
import time
import logging
from sqlalchemy.orm import Session
from app.api import deps
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.logging_config import setup_logging
from app.db import models
from app.db.session import engine, Base
from app.api import auth, users, workflows, manager, finance, ai


# Initialize Logging
setup_logging()

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Multi-Tenant Workflow Automation API",
    description="Backend for automated multi-tenant workflows",
    openapi_url="/api/openapi.json",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# Set up CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with actual frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files
os.makedirs("static/uploads/profiles", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Logging Middleware
logger = logging.getLogger(__name__)

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    
    # Log incoming request
    client_ip = request.client.host if request.client else "unknown"
    logger.info(f"Incoming Request: {request.method} {request.url.path} from {client_ip}")
    
    response = await call_next(request)
    
    # Log completed request
    process_time = time.time() - start_time
    logger.info(f"Completed Request: {request.method} {request.url.path} | Status: {response.status_code} | Time: {process_time:.4f}s")
    
    return response

# Include Routers
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(users.router, prefix="/users", tags=["users"])
app.include_router(workflows.router, prefix="/workflows", tags=["workflows"])
app.include_router(manager.router, prefix="/manager", tags=["manager"])
app.include_router(finance.router, prefix="/finance", tags=["finance"])
app.include_router(ai.router, prefix="/ai", tags=["ai-engine"])


@app.get("/admin", response_class=HTMLResponse)
def admin_dashboard(db: Session = Depends(deps.get_db)):
    users = db.query(models.User).all()
    
    table_rows = ""
    for user in users:
        table_rows += f"<tr><td>{user.id}</td><td>{user.email}</td><td>{user.username}</td><td>{user.role}</td><td>{user.created_at}</td></tr>"
    
    html_content = f"""
    <html>
        <head>
            <title>Admin Dashboard</title>
            <style>
                body {{ font-family: sans-serif; padding: 20px; background-color: #f4f4f9; }}
                table {{ width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 0 20px rgba(0,0,0,0.1); }}
                th, td {{ padding: 12px 15px; text-align: left; border-bottom: 1px solid #ddd; }}
                th {{ background-color: #009879; color: white; }}
                tr:hover {{ background-color: #f5f5f5; }}
                h1 {{ color: #333; }}
            </style>
        </head>
        <body>
            <h1>Live User Dashboard</h1>
            <table>
                <thead>
                    <tr><th>ID</th><th>Email</th><th>Username</th><th>Role</th><th>Created At</th></tr>
                </thead>
                <tbody>
                    {table_rows}
                </tbody>
            </table>
            <p><i>Tip: Refresh this page after signing up to see new data!</i></p>
        </body>
    </html>
    """
    return HTMLResponse(content=html_content)

@app.get("/")
def root():
    return {"message": "Welcome to the API"}
