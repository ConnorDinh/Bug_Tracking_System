"""Pydantic schemas for user create/update/response payloads."""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime
from app.core.roles import Role

class UserBase(BaseModel):
    email: EmailStr = Field(..., description="The email of the user")
    name: str = Field(min_length=1, max_length=100, description="The name of the user")
    role: Role = Field(default=Role.REPORTER, description="The role of the user")

class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=100, description="The password of the user")

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=6)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[Role] = None

class UserResponse(UserBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True
