"""Bug CRUD routes (JWT required).

Validates project/module/user FKs, writes activity-log entries on create/update,
sets `resolved_at` from status, and deletes related activity logs on delete.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.dependencies import get_current_user
from app.schemas.bug import BugCreate, BugUpdate, BugResponse, Status
from app.models.bug import Bug
from app.models.project import Project
from app.models.module import Module
from app.models.user import User
from app.models.activity_log import ActivityLog
from app.services.activity_log import log_activity, value_to_str
from datetime import datetime
from typing import List

router = APIRouter(
    prefix="/bugs",
    tags=["Bugs"],
    dependencies=[Depends(get_current_user)],
)

TRACKED_FIELDS = (
    "title",
    "description",
    "severity",
    "priority",
    "status",
    "project_id",
    "module_id",
    "assigned_to",
)


def validate_project(project_id: int, db: Session):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


def validate_module(module_id: int, project_id: int, db: Session):
    module = db.query(Module).filter(Module.id == module_id, Module.project_id == project_id).first()
    if not module:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")
    return module


def validate_user(user_id: int, db: Session):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.post("/", response_model=BugResponse, status_code=status.HTTP_201_CREATED)
def create_bug(
    bug: BugCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    validate_project(bug.project_id, db)
    validate_module(bug.module_id, bug.project_id, db)
    validate_user(bug.created_by, db)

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
    db.flush()

    log_activity(
        db,
        bug_id=new_bug.id,
        user_id=current_user.id,
        action="created",
        new_value=new_bug.title,
    )

    db.commit()
    db.refresh(new_bug)

    return new_bug


@router.get("/", response_model=List[BugResponse])
def get_bugs(db: Session = Depends(get_db)):
    return db.query(Bug).all()


@router.get("/{bug_id}", response_model=BugResponse)
def get_bug(bug_id: int, db: Session = Depends(get_db)):
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")
    return bug


@router.put("/{bug_id}", response_model=BugResponse)
def update_bug(
    bug_id: int,
    updated_bug: BugUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")

    new_project_id = updated_bug.project_id if updated_bug.project_id is not None else bug.project_id
    new_module_id = updated_bug.module_id if updated_bug.module_id is not None else bug.module_id

    validate_project(new_project_id, db)
    validate_module(new_module_id, new_project_id, db)

    if updated_bug.assigned_to is not None:
        validate_user(updated_bug.assigned_to, db)

    for field in TRACKED_FIELDS:
        new_value = getattr(updated_bug, field)
        if new_value is None:
            continue

        old_value = getattr(bug, field)
        old_str = value_to_str(old_value)
        new_str = value_to_str(new_value)

        if old_str != new_str:
            log_activity(
                db,
                bug_id=bug.id,
                user_id=current_user.id,
                action=f"{field}_changed",
                old_value=old_str,
                new_value=new_str,
            )

        setattr(bug, field, new_value)

    if updated_bug.status is not None:
        if updated_bug.status in [Status.RESOLVED, Status.CLOSED]:
            if bug.resolved_at is None:
                bug.resolved_at = datetime.now()
        elif updated_bug.status in [Status.OPEN, Status.ASSIGNED, Status.IN_PROGRESS, Status.REOPENED]:
            bug.resolved_at = None

    db.commit()
    db.refresh(bug)

    return bug


@router.delete("/{bug_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bug(bug_id: int, db: Session = Depends(get_db)):
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")

    db.query(ActivityLog).filter(ActivityLog.bug_id == bug_id).delete()
    db.delete(bug)
    db.commit()
