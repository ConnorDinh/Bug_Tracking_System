"""Authentication routes: register, login, Swagger token form, and /me."""

from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse
from app.schemas.auth import LoginRequest, TokenResponse
from app.core.security import hash_password, verify_password, create_access_token
from app.core.config import ACCESS_TOKEN_EXPIRE_MINUTES
from app.core.roles import Role
from app.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _authenticate_user(email: str, password: str, db: Session) -> User:
    """Validate email/password and return the user, or raise 401."""
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def _issue_token(user: User) -> TokenResponse:
    """Build a TokenResponse JWT for the given user id (`sub`)."""
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    return TokenResponse(access_token=access_token)


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    """Create a new user and return an access token. Public registration always
    creates a reporter; only an admin can change a user's role afterward."""
    existing_user = db.query(User).filter(User.email == user.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already exists",
        )

    new_user = User(
        email=user.email,
        password_hash=hash_password(user.password),
        name=user.name,
        role=Role.REPORTER.value,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return _issue_token(new_user)


@router.post("/login", response_model=TokenResponse)
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate with JSON email/password and return an access token."""
    user = _authenticate_user(credentials.email, credentials.password, db)
    return _issue_token(user)


@router.post("/token", response_model=TokenResponse, include_in_schema=False)
def login_for_swagger(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Form-based login so Swagger's Authorize button works (username = email)."""
    user = _authenticate_user(form_data.username, form_data.password, db)
    return _issue_token(user)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return current_user
