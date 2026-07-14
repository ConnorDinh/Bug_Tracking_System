"""Bug routes (JWT required).

Creation always forces status=open, unassigned, and creator=current user.
Status/assignment/priority changes only happen through the dedicated
/transitions, /assignment, and /priority endpoints, which enforce the legal
transition graph and write exactly one activity-log entry per changed field.
PUT only edits descriptive fields (title/description/severity/project/module).
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.dependencies import get_current_user
from app.core.authorization import require_role, is_bug_creator, is_manager_or_admin
from app.core.roles import Role
from app.schemas.bug import (
    BugCreate,
    BugUpdate,
    BugResponse,
    BugTransitionRequest,
    BugAssignmentRequest,
    BugPriorityRequest,
    Status,
)
from app.models.bug import Bug
from app.models.project import Project
from app.models.module import Module
from app.models.user import User
from app.models.activity_log import ActivityLog
from app.services.activity_log import log_activity, value_to_str
from app.services.bug_workflow import transition_bug, assign_bug, change_priority
from typing import List

router = APIRouter(
    prefix="/bugs",
    tags=["Bugs"],
    dependencies=[Depends(get_current_user)],
)

DESCRIPTIVE_FIELDS = ("title", "description", "severity", "project_id", "module_id")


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


def _get_bug_or_404(bug_id: int, db: Session) -> Bug:
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")
    return bug


@router.post("/", response_model=BugResponse, status_code=status.HTTP_201_CREATED)
def create_bug(
    bug: BugCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    validate_project(bug.project_id, db)
    validate_module(bug.module_id, bug.project_id, db)

    new_bug = Bug(
        title=bug.title,
        description=bug.description,
        severity=bug.severity.value,
        priority="medium",
        status=Status.OPEN.value,
        project_id=bug.project_id,
        module_id=bug.module_id,
        created_by=current_user.id,
        assigned_to=None,
    )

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
    return _get_bug_or_404(bug_id, db)


@router.put("/{bug_id}", response_model=BugResponse)
def update_bug(
    bug_id: int,
    updated_bug: BugUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bug = _get_bug_or_404(bug_id, db)

    creator_editing_while_open = is_bug_creator(current_user, bug) and bug.status == Status.OPEN.value
    if not (creator_editing_while_open or is_manager_or_admin(current_user)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the reporter (while Open) or a manager/admin may edit this bug.",
        )

    new_project_id = updated_bug.project_id if updated_bug.project_id is not None else bug.project_id
    new_module_id = updated_bug.module_id if updated_bug.module_id is not None else bug.module_id

    validate_project(new_project_id, db)
    validate_module(new_module_id, new_project_id, db)

    for field in DESCRIPTIVE_FIELDS:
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

        setattr(bug, field, new_value.value if hasattr(new_value, "value") else new_value)

    db.commit()
    db.refresh(bug)

    return bug


@router.post("/{bug_id}/transitions", response_model=BugResponse)
def transition_bug_status(
    bug_id: int,
    body: BugTransitionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bug = _get_bug_or_404(bug_id, db)
    transition_bug(db, bug, body.to_status, current_user)
    db.commit()
    db.refresh(bug)
    return bug


@router.patch("/{bug_id}/assignment", response_model=BugResponse)
def assign_bug_route(
    bug_id: int,
    body: BugAssignmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bug = _get_bug_or_404(bug_id, db)
    developer = validate_user(body.assigned_to, db)
    assign_bug(db, bug, developer, current_user)
    db.commit()
    db.refresh(bug)
    return bug


@router.patch("/{bug_id}/priority", response_model=BugResponse)
def change_bug_priority(
    bug_id: int,
    body: BugPriorityRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    bug = _get_bug_or_404(bug_id, db)
    change_priority(db, bug, body.priority, current_user)
    db.commit()
    db.refresh(bug)
    return bug


@router.delete(
    "/{bug_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role(Role.ADMIN))],
)
def delete_bug(bug_id: int, db: Session = Depends(get_db)):
    bug = _get_bug_or_404(bug_id, db)

    db.query(ActivityLog).filter(ActivityLog.bug_id == bug_id).delete()
    db.delete(bug)
    db.commit()
