"""Pydantic schemas for comment create/update/response payloads."""

from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class CommentBase(BaseModel):
    comment_text: str = Field(min_length=1, max_length=1000, description="The content of the comment")

class CommentCreate(CommentBase):
    """user_id is never accepted from the client; it is always the authenticated user."""
    bug_id: int = Field(..., description="The ID of the bug")

class CommentUpdate(BaseModel):
    comment_text: Optional[str] = Field(default=None, min_length=1, max_length=1000, description="The content of the comment")

class CommentResponse(CommentBase):
    id: int
    bug_id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True