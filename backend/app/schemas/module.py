"""Pydantic schemas for module create/update/response payloads."""

from pydantic import BaseModel
from typing import Optional


class ModuleBase(BaseModel):
    name: str
    project_id: int


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = None
    project_id: Optional[int] = None


class ModuleResponse(ModuleBase):
    id: int

    class Config:
        from_attributes = True