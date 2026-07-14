"""Application entry point: creates tables, configures CORS, and mounts all API routers."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.database import engine, Base
from app import models
from app.routers import project, module, user, bug, comment, auth, activity_log, dashboard, prediction

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Bug Tracking System API",
    description="Backend API for reporting, assigning, tracking, and analyzing software bugs.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(project.router)
app.include_router(module.router)
app.include_router(user.router)
app.include_router(bug.router)
app.include_router(comment.router)
app.include_router(activity_log.router)
app.include_router(dashboard.router)
app.include_router(prediction.router)

@app.get("/")
def root():
    """Liveness message for quick sanity checks."""
    return {"message": "Bug Tracking System API is running"}


@app.get("/health")
def health_check():
    """Health probe used by monitors and local checks."""
    return {"status": "healthy"}