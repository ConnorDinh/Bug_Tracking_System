"""Comment routes (JWT required): create, list all, and get by id."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.dependencies import get_current_user
from app.schemas.comment import CommentCreate, CommentUpdate, CommentResponse
from app.models.bug import Bug
from app.models.user import User
from datetime import datetime
from typing import List
from app.models.comment import Comment

router = APIRouter(prefix="/comments", tags=["Comments"], dependencies=[Depends(get_current_user)],)

@router.post("/", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def create_comment(comment: CommentCreate, db: Session = Depends(get_db)):
    bug = db.query(Bug).filter(Bug.id == comment.bug_id).first()
    if not bug:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")
    
    user = db.query(User).filter(User.id == comment.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    new_comment = Comment(comment_text=comment.comment_text, bug_id=comment.bug_id, user_id=comment.user_id)
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)

    return new_comment

@router.get("/", response_model=List[CommentResponse])
def get_comments(db: Session = Depends(get_db)):
    comments = db.query(Comment).all()
    return comments

@router.get("/{comment_id}", response_model=CommentResponse)
def get_comment(comment_id: int, db: Session = Depends(get_db)):
    comment = db.query(Comment).filter(Comment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")
    
    return comment