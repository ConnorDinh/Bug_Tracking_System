"""Role-based authorization dependency and ownership/assignment helper predicates."""

from fastapi import Depends, HTTPException, status

from app.core.roles import Role
from app.dependencies import get_current_user
from app.models.bug import Bug
from app.models.user import User


def require_role(*roles: Role):
    """FastAPI dependency factory: 403s unless current_user.role is one of `roles`."""
    allowed = {role.value for role in roles}

    def dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action",
            )
        return current_user

    return dependency


def is_manager_or_admin(user: User) -> bool:
    return user.role in (Role.MANAGER.value, Role.ADMIN.value)


def is_bug_creator(user: User, bug: Bug) -> bool:
    return bug.created_by == user.id


def is_assigned_developer(user: User, bug: Bug) -> bool:
    return bug.assigned_to == user.id and user.role == Role.DEVELOPER.value
