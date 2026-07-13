"""Pydantic schemas for dashboard summary, bug-zero, PSP, and module-risk responses."""

from pydantic import BaseModel
from typing import Optional


class DashboardSummary(BaseModel):
    total_bugs: int
    open_bugs: int
    closed_bugs: int
    critical_bugs: int
    average_resolution_time_days: Optional[float] = None


class BugZeroStatus(BaseModel):
    achieved: bool
    status: str
    open_bugs: int
    critical_open_bugs: int


class PspMetrics(BaseModel):
    user_id: int
    bugs_assigned: int
    bugs_resolved: int
    bugs_reopened: int
    average_resolution_time_days: Optional[float] = None
    productivity_summary: str


class ModuleRisk(BaseModel):
    module: str
    module_id: int
    total_bugs: int
    critical_bugs: int
    reopened_bugs: int
    risk: str
