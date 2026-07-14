"""Helpers for writing bug activity-log rows and normalizing values to strings."""

from sqlalchemy.orm import Session

from app.models.activity_log import ActivityLog


def log_activity(
    db: Session,
    *,
    bug_id: int,
    user_id: int,
    action: str,
    old_value: str | None = None,
    new_value: str | None = None,
) -> ActivityLog:
    """Stage an ActivityLog row on the session (caller commits)."""
    entry = ActivityLog(
        bug_id=bug_id,
        user_id=user_id,
        action=action,
        old_value=old_value,
        new_value=new_value,
    )
    db.add(entry)
    return entry


def value_to_str(value) -> str | None:
    """Convert enums/scalars to a string for old_value/new_value columns."""
    if value is None:
        return None
    return str(value.value) if hasattr(value, "value") else str(value)
