"""Bug status transition graph, assignment, and priority-change service logic.

Encodes the legal status transition graph, the actor authorized for each edge,
and applies a change plus its ActivityLog entry atomically (caller commits).
Every function raises HTTPException(409) for an illegal transition/state and
HTTPException(403) for an unauthorized actor, before any write is staged.
"""

from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.authorization import is_bug_creator, is_manager_or_admin
from app.core.roles import Role
from app.models.bug import Bug
from app.models.user import User
from app.schemas.bug import Status
from app.services.activity_log import log_activity, value_to_str

# actor check: given (current_user, bug) -> bool
_ASSIGNED_DEVELOPER = "assigned_developer"
_REPORTER_OR_MANAGER = "reporter_or_manager"

TRANSITIONS: dict[tuple[Status, Status], str] = {
    (Status.ASSIGNED, Status.IN_PROGRESS): _ASSIGNED_DEVELOPER,
    (Status.IN_PROGRESS, Status.RESOLVED): _ASSIGNED_DEVELOPER,
    (Status.RESOLVED, Status.TESTING): _REPORTER_OR_MANAGER,
    (Status.TESTING, Status.CLOSED): _REPORTER_OR_MANAGER,
    (Status.TESTING, Status.REOPENED): _REPORTER_OR_MANAGER,
}


def _actor_is_authorized(actor: str, current_user: User, bug: Bug) -> bool:
    if actor == _ASSIGNED_DEVELOPER:
        return bug.assigned_to == current_user.id and current_user.role == Role.DEVELOPER.value
    if actor == _REPORTER_OR_MANAGER:
        return is_bug_creator(current_user, bug) or is_manager_or_admin(current_user)
    return False


def _apply_resolved_at(bug: Bug, new_status: Status) -> None:
    if new_status in (Status.RESOLVED, Status.CLOSED):
        if bug.resolved_at is None:
            bug.resolved_at = datetime.now()
    elif new_status in (Status.OPEN, Status.ASSIGNED, Status.IN_PROGRESS, Status.REOPENED):
        bug.resolved_at = None


def transition_bug(db: Session, bug: Bug, to_status: Status, current_user: User) -> Bug:
    """Move `bug` to `to_status` if the edge is legal and the actor is authorized."""
    current_status = Status(bug.status)
    edge = (current_status, to_status)
    actor = TRANSITIONS.get(edge)

    if actor is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot move a bug from '{current_status.value}' to '{to_status.value}'.",
        )

    if not _actor_is_authorized(actor, current_user, bug):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to perform this transition.",
        )

    old_str = value_to_str(bug.status)
    bug.status = to_status.value
    _apply_resolved_at(bug, to_status)

    log_activity(
        db,
        bug_id=bug.id,
        user_id=current_user.id,
        action="status_changed",
        old_value=old_str,
        new_value=value_to_str(bug.status),
    )

    return bug


def assign_bug(db: Session, bug: Bug, assigned_to: User, current_user: User) -> Bug:
    """Assign/reassign `bug` to a developer. Only legal from Open or Reopened."""
    if not is_manager_or_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a manager or admin may assign a bug.",
        )

    current_status = Status(bug.status)
    if current_status not in (Status.OPEN, Status.REOPENED):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot assign a bug in '{current_status.value}' status.",
        )

    if assigned_to.role != Role.DEVELOPER.value:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A bug may only be assigned to a user with the developer role.",
        )

    old_assigned_str = value_to_str(bug.assigned_to)
    old_status_str = value_to_str(bug.status)

    bug.assigned_to = assigned_to.id
    bug.status = Status.ASSIGNED.value

    log_activity(
        db,
        bug_id=bug.id,
        user_id=current_user.id,
        action="assigned_to_changed",
        old_value=old_assigned_str,
        new_value=value_to_str(bug.assigned_to),
    )
    log_activity(
        db,
        bug_id=bug.id,
        user_id=current_user.id,
        action="status_changed",
        old_value=old_status_str,
        new_value=value_to_str(bug.status),
    )

    return bug


def change_priority(db: Session, bug: Bug, new_priority, current_user: User) -> Bug:
    """Change bug priority. Manager/admin only, any status."""
    if not is_manager_or_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a manager or admin may change bug priority.",
        )

    old_str = value_to_str(bug.priority)
    bug.priority = new_priority.value
    new_str = value_to_str(bug.priority)

    if old_str != new_str:
        log_activity(
            db,
            bug_id=bug.id,
            user_id=current_user.id,
            action="priority_changed",
            old_value=old_str,
            new_value=new_str,
        )

    return bug
