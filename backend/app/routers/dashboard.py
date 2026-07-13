"""Dashboard analytics routes: summary, bug-zero, PSP metrics, heuristic module risk."""

from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies import get_current_user
from app.models.bug import Bug
from app.models.module import Module
from app.models.user import User
from app.models.activity_log import ActivityLog
from app.schemas.dashboard import (DashboardSummary,BugZeroStatus,PspMetrics,ModuleRisk,)
from app.schemas.bug import Status, Severity

router = APIRouter(prefix="/dashboard",tags=["Dashboard"],dependencies=[Depends(get_current_user)],)

OPEN_STATUSES = [
    Status.OPEN.value,
    Status.ASSIGNED.value,
    Status.IN_PROGRESS.value,
    Status.TESTING.value,
    Status.REOPENED.value,
]


def _avg_resolution_days(bugs: list[Bug]) -> float | None:
    durations = []
    for bug in bugs:
        if bug.resolved_at is None or bug.created_at is None:
            continue
        created = bug.created_at
        resolved = bug.resolved_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        if resolved.tzinfo is None:
            resolved = resolved.replace(tzinfo=timezone.utc)
        durations.append((resolved - created).total_seconds() / 86400)

    if not durations:
        return None
    return round(sum(durations) / len(durations), 1)


def _reopened_bug_ids(db: Session) -> set[int]:
    rows = (db.query(ActivityLog.bug_id).filter(ActivityLog.action == "status_changed",ActivityLog.new_value == Status.REOPENED.value,).distinct().all())
    return {row[0] for row in rows}


def _module_risk_level(total: int, critical: int, reopened: int) -> str:
    """Map counts to High/Medium/Low using a weighted heuristic score."""
    score = (critical * 3) + (reopened * 2) + (total * 0.5)
    if critical >= 3 or score >= 12:
        return "High"
    if critical >= 1 or reopened >= 1 or total >= 5:
        return "Medium"
    return "Low"


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_db)):
    """Overall bug counts and average resolution time in days."""
    total_bugs = db.query(func.count(Bug.id)).scalar() or 0
    open_bugs = (db.query(func.count(Bug.id)).filter(Bug.status.in_(OPEN_STATUSES)).scalar() or 0)
    closed_bugs = (db.query(func.count(Bug.id)).filter(Bug.status == Status.CLOSED.value).scalar() or 0)
    critical_bugs = (db.query(func.count(Bug.id)).filter(Bug.severity == Severity.CRITICAL.value).scalar() or 0)

    resolved_bugs = (db.query(Bug).filter(Bug.resolved_at.isnot(None)).all())

    return DashboardSummary(
        total_bugs=total_bugs,
        open_bugs=open_bugs,
        closed_bugs=closed_bugs,
        critical_bugs=critical_bugs,
        average_resolution_time_days=_avg_resolution_days(resolved_bugs),
    )


@router.get("/bug-zero", response_model=BugZeroStatus)
def get_bug_zero_status(db: Session = Depends(get_db)):
    """Bug Zero is achieved only when there are zero open bugs."""
    open_bugs = (db.query(func.count(Bug.id)).filter(Bug.status.in_(OPEN_STATUSES)).scalar() or 0)
    critical_open_bugs = (db.query(func.count(Bug.id)).filter(Bug.status.in_(OPEN_STATUSES),Bug.severity == Severity.CRITICAL.value,).scalar() or 0)
    achieved = open_bugs == 0

    return BugZeroStatus(
        achieved=achieved,
        status="Achieved" if achieved else "Not Achieved",
        open_bugs=open_bugs,
        critical_open_bugs=critical_open_bugs,
    )


@router.get("/psp/{user_id}", response_model=PspMetrics)
def get_psp_metrics(user_id: int, db: Session = Depends(get_db)):
    """Personal Software Process metrics for one developer (by assigned bugs)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    assigned_bugs = db.query(Bug).filter(Bug.assigned_to == user_id).all()
    bugs_assigned = len(assigned_bugs)

    bugs_resolved = sum(1 for bug in assigned_bugs if bug.status in (Status.RESOLVED.value, Status.CLOSED.value) or bug.resolved_at is not None)

    reopened_ids = _reopened_bug_ids(db)
    bugs_reopened = sum(1 for bug in assigned_bugs if bug.id in reopened_ids or bug.status == Status.REOPENED.value)

    resolved_for_avg = [bug for bug in assigned_bugs if bug.resolved_at is not None]
    avg_days = _avg_resolution_days(resolved_for_avg)

    if bugs_assigned == 0:
        summary = "No bugs assigned yet."
    elif bugs_resolved == bugs_assigned and bugs_reopened == 0:
        summary = "Excellent - all assigned bugs resolved with no reopenings."
    elif bugs_reopened > bugs_resolved:
        summary = "Needs attention - reopen rate is high relative to resolutions."
    elif avg_days is not None and avg_days <= 3:
        summary = "Strong productivity - bugs are being resolved quickly."
    else:
        summary = "Steady progress - continue clearing open assigned bugs."

    return PspMetrics(
        user_id=user_id,
        bugs_assigned=bugs_assigned,
        bugs_resolved=bugs_resolved,
        bugs_reopened=bugs_reopened,
        average_resolution_time_days=avg_days,
        productivity_summary=summary,
    )


@router.get("/module-risk", response_model=list[ModuleRisk])
def get_module_risk(db: Session = Depends(get_db)):
    """Rule-based High/Medium/Low risk ranking for each module."""
    modules = db.query(Module).all()
    reopened_ids = _reopened_bug_ids(db)
    results: list[ModuleRisk] = []

    for module in modules:
        bugs = db.query(Bug).filter(Bug.module_id == module.id).all()
        total = len(bugs)
        critical = sum(1 for bug in bugs if bug.severity == Severity.CRITICAL.value)
        reopened = sum(1 for bug in bugs if bug.id in reopened_ids or bug.status == Status.REOPENED.value)
        results.append(
            ModuleRisk(
                module=module.name,
                module_id=module.id,
                total_bugs=total,
                critical_bugs=critical,
                reopened_bugs=reopened,
                risk=_module_risk_level(total, critical, reopened),
            )
        )

    risk_order = {"High": 0, "Medium": 1, "Low": 2}
    results.sort(key=lambda item: (risk_order.get(item.risk, 3), -item.total_bugs))
    return results
