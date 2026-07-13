"""Activity-log read routes: per-bug history and global list (JWT required)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database.database import get_db
from app.dependencies import get_current_user
from app.models.activity_log import ActivityLog
from app.models.bug import Bug
from app.schemas.activity_log import ActivityLogResponse

router = APIRouter(tags=["Activity Logs"], dependencies=[Depends(get_current_user)])


@router.get("/bugs/{bug_id}/activity-logs", response_model=List[ActivityLogResponse])
def get_bug_activity_logs(bug_id: int, db: Session = Depends(get_db)):
    """Return activity for one bug, newest first."""
    bug = db.query(Bug).filter(Bug.id == bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")

    return (
        db.query(ActivityLog)
        .filter(ActivityLog.bug_id == bug_id)
        .order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc())
        .all()
    )


@router.get("/activity-logs", response_model=List[ActivityLogResponse])
def get_activity_logs(db: Session = Depends(get_db)):
    """Return all activity logs across bugs, newest first."""
    return (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc())
        .all()
    )
