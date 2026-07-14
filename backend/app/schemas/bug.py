"""Pydantic schemas and enums for bug create/update/response payloads."""

from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import datetime
from enum import Enum

class Severity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class Priority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"

class Status(str, Enum):
    OPEN = "open"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    TESTING = "testing"
    CLOSED = "closed"
    REOPENED = "reopened"

class BugBase(BaseModel):
    title: str = Field(min_length=1, max_length=200, description="The title of the bug")
    description: str = Field(min_length=1, description="The description of the bug")
    severity: Severity = Severity.MEDIUM
    project_id: int = Field(..., description="The ID of the project")
    module_id: int = Field(..., description="The ID of the module")

    @field_validator("title", "description")
    @classmethod
    def _not_blank_after_trim(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be blank")
        return stripped

class BugCreate(BugBase):
    """Client-supplied fields at creation time. status, created_by, assigned_to,
    and priority are always server-assigned and cannot be set here."""
    pass

class BugUpdate(BaseModel):
    """Editable descriptive fields only. status/assigned_to/priority go through
    the dedicated /transitions, /assignment, and /priority endpoints."""
    title: Optional[str] = Field(default=None, min_length=1, max_length=200, description="The title of the bug")
    description: Optional[str] = Field(default=None, min_length=1, description="The description of the bug")
    severity: Optional[Severity] = None
    project_id: Optional[int] = None
    module_id: Optional[int] = None

    @field_validator("title", "description")
    @classmethod
    def _not_blank_after_trim(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be blank")
        return stripped

class BugTransitionRequest(BaseModel):
    to_status: Status

class BugAssignmentRequest(BaseModel):
    assigned_to: int = Field(..., description="The ID of the developer to assign")

class BugPriorityRequest(BaseModel):
    priority: Priority

class BugResponse(BugBase):
    id: int
    priority: Priority
    status: Status
    created_by: int
    assigned_to: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True
