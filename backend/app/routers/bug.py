from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.schemas.bug import BugCreate, BugUpdate, BugResponse, Status
from app.models.bug import Bug
from app.models.project import Project
from app.models.module import Module
from app.models.user import User
from datetime import datetime
from typing import List

router = APIRouter(prefix="/bugs", tags=["Bugs"])

def validate_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    return project

def validate_module(module_id: int, project_id: int, db: Session = Depends(get_db)):
    module = db.query(Module).filter(Module.id == module_id, Module.project_id == project_id).first()
    if not module:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

    return module

def validate_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    return user

@router.post("/", response_model=BugResponse, status_code=status.HTTP_201_CREATED)
def create_bug(bug: BugCreate, db: Session = Depends(get_db)):
    project = validate_project(bug.project_id, db)
    module = validate_module(bug.module_id, bug.project_id, db)
    user = validate_user(bug.created_by, db)

    if bug.assigned_to is not None:
        validate_user(bug.assigned_to, db)

    new_bug = Bug(
        title=bug.title,
        description=bug.description,
        severity=bug.severity,  
        priority=bug.priority,
        status=bug.status,
        project_id=bug.project_id,
        module_id=bug.module_id,
        created_by=bug.created_by,
        assigned_to=bug.assigned_to,
    )
    
    if bug.status in [Status.RESOLVED, Status.CLOSED]:
        new_bug.resolved_at = datetime.now()

    db.add(new_bug)
    db.commit()
    db.refresh(new_bug)

    return new_bug

@router.get("/", response_model=List[BugResponse])
def get_bugs(db: Session = Depends(get_db)):
    bugs = db.query(Bug).all()
    return bugs

@router.get("/{bug_id}", response_model=BugResponse)
def get_bug(bug_id: int, db: Session = Depends(get_db)):
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")

    return bug

@router.put("/{bug_id}", response_model=BugResponse)
def update_bug(bug_id: int, bug: BugUpdate, db: Session = Depends(get_db)):
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")

    new_project_id = (bug.project_id if bug.project_id is not None else bug.project_id)
    new_module_id = (bug.module_id if bug.module_id is not None else bug.module_id)

    validate_project(new_project_id, db)
    validate_module(new_module_id, new_project_id, db)
    
    if bug.assigned_to is not None:
        validate_user(bug.assigned_to, db)

    if bug.title is not None:
        bug.title = bug.title
    if bug.description is not None:
        bug.description = bug.description
    if bug.severity is not None:
        bug.severity = bug.severity
    if bug.priority is not None:
        bug.priority = bug.priority
    if bug.project_id is not None:
        bug.project_id = bug.project_id
    if bug.module_id is not None:
        bug.module_id = bug.module_id
    if bug.assigned_to is not None:
        bug.assigned_to = bug.assigned_to
    if bug.status is not None:
        bug.status = bug.status
        if bug.status in [Status.RESOLVED, Status.CLOSED]:
            if bug.resolved_at is None:
                bug.resolved_at = datetime.now()
        elif bug.status in [Status.OPEN, Status.ASSIGNED, Status.IN_PROGRESS, Status.REOPENED]:
            bug.resolved_at = None
    
    db.commit()
    db.refresh(bug)

    return bug

@router.delete("/{bug_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bug(bug_id: int, db: Session = Depends(get_db)):
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")
    
    db.delete(bug)
    db.commit()

    return {"message": "Bug deleted successfully"}
