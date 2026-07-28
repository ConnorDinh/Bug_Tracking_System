"""Shared pytest fixtures: isolated in-memory SQLite DB, test client, and one
authenticated user per role."""

import sys
from pathlib import Path

# Allow `pytest` from backend/ or backend/app/ — package root is backend/
_BACKEND_ROOT = Path(__file__).resolve().parents[2]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from app.database.database import Base, get_db
from app.main import app
from app.core.security import hash_password
from app.core.roles import Role
from app.models.user import User
from app.models.project import Project
from app.models.module import Module

TEST_DATABASE_URL = "sqlite://"

engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)


@event.listens_for(engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def _reset_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def _override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = _override_get_db


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


def _make_user(db_session, name: str, email: str, role: Role) -> User:
    user = User(
        name=name,
        email=email,
        password_hash=hash_password("password123"),
        role=role.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def _auth_headers(client: TestClient, email: str) -> dict:
    response = client.post("/auth/login", json={"email": email, "password": "password123"})
    assert response.status_code == 200, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def reporter(db_session):
    return _make_user(db_session, "Rita Reporter", "reporter@example.com", Role.REPORTER)


@pytest.fixture
def developer(db_session):
    return _make_user(db_session, "Dev Developer", "developer@example.com", Role.DEVELOPER)


@pytest.fixture
def other_developer(db_session):
    return _make_user(db_session, "Other Developer", "other-developer@example.com", Role.DEVELOPER)


@pytest.fixture
def manager(db_session):
    return _make_user(db_session, "Mia Manager", "manager@example.com", Role.MANAGER)


@pytest.fixture
def admin(db_session):
    return _make_user(db_session, "Alex Admin", "admin@example.com", Role.ADMIN)


@pytest.fixture
def reporter_headers(client, reporter):
    return _auth_headers(client, reporter.email)


@pytest.fixture
def developer_headers(client, developer):
    return _auth_headers(client, developer.email)


@pytest.fixture
def other_developer_headers(client, other_developer):
    return _auth_headers(client, other_developer.email)


@pytest.fixture
def manager_headers(client, manager):
    return _auth_headers(client, manager.email)


@pytest.fixture
def admin_headers(client, admin):
    return _auth_headers(client, admin.email)


@pytest.fixture
def project(db_session):
    project = Project(name="Test Project", description="A project for tests")
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)
    return project


@pytest.fixture
def module(db_session, project):
    module = Module(name="Test Module", project_id=project.id)
    db_session.add(module)
    db_session.commit()
    db_session.refresh(module)
    return module


