"""User account ORM model (auth identity, role, hashed password)."""

from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from app.database.database import Base


class User(Base):
    """Application user stored in the `users` table."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="developer")

    created_at = Column(DateTime(timezone=True), server_default=func.now())