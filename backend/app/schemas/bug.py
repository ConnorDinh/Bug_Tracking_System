"""Pydantic schemas and enums for bug create/update/response payloads."""

from pydantic import BaseModel, Field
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
    priority: Priority = Priority.MEDIUM
    status: Status = Status.OPEN
    project_id: int = Field(..., description="The ID of the project")
    module_id: int = Field(..., description="The ID of the module")
    created_by: int = Field(..., description="The ID of the user who created the bug")
    assigned_to: Optional[int] = Field(default=None, description="The ID of the user who is assigned to the bug")

class BugCreate(BugBase):
    pass

class BugUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200, description="The title of the bug")
    description: Optional[str] = Field(default=None, min_length=1, description="The description of the bug")
    severity: Optional[Severity] = None
    priority: Optional[Priority] = None
    status: Optional[Status] = None
    project_id: Optional[int] = None
    module_id: Optional[int] = None
    assigned_to: Optional[int] = None
    
class BugResponse(BugBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True
