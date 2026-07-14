"""Application role enum shared by schemas, models, and authorization checks."""

from enum import Enum


class Role(str, Enum):
    REPORTER = "reporter"
    DEVELOPER = "developer"
    MANAGER = "manager"
    ADMIN = "admin"
