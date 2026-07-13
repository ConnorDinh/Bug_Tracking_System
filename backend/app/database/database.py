"""SQLAlchemy engine, session factory, declarative Base, and FastAPI `get_db` dependency."""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = "sqlite:///./bug_tracking.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    """Yield a DB session per request and always close it afterward."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()