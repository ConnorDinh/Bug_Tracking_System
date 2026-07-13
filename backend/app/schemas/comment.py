"""Pydantic schemas for comment create/update/response payloads."""

from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class CommentBase(BaseModel):
    comment_text: str = Field(min_length=1, max_length=1000, description="The content of the comment")
    bug_id: int = Field(..., description="The ID of the bug")
    user_id: int = Field(..., description="The ID of the user")

class CommentCreate(CommentBase):
    pass

class CommentUpdate(BaseModel):
    comment_text: Optional[str] = Field(default=None, min_length=1, max_length=1000, description="The content of the comment")

class CommentResponse(CommentBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True