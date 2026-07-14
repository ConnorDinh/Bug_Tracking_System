"""User CRUD routes (JWT required). Email uniqueness is enforced on create/update."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies import get_current_user
from app.core.authorization import require_role
from app.core.roles import Role
from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate, UserResponse
from app.core.security import hash_password

router = APIRouter(prefix="/users", tags=["Users"], dependencies=[Depends(get_current_user)],)

@router.post(
    "/",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role(Role.ADMIN))],
)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == user.email).first()

    if existing_user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User already exists")

    new_user = User(
        email=user.email,
        password_hash=hash_password(user.password),
        name=user.name,
        role=user.role.value
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

@router.get("/", response_model=list[UserResponse])
def get_users(db: Session = Depends(get_db)):
    return db.query(User).all()

@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user

@router.put(
    "/{user_id}",
    response_model=UserResponse,
    dependencies=[Depends(require_role(Role.ADMIN))],
)
def update_user(user_id: int, updated_user: UserUpdate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if updated_user.email is not None:
        email_exists = db.query(User).filter(
            User.email == updated_user.email,
            User.id != user_id
        ).first()
        if email_exists:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists")
        user.email = updated_user.email

    if updated_user.password is not None:
        user.password_hash = hash_password(updated_user.password)

    if updated_user.name is not None:
        user.name = updated_user.name

    if updated_user.role is not None:
        user.role = updated_user.role.value

    db.commit()
    db.refresh(user)

    return user

@router.delete("/{user_id}", dependencies=[Depends(require_role(Role.ADMIN))])
def delete_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.delete(user)
    db.commit()

    return {"message": "User deleted successfully"}