"""
Shared test fixtures for all test modules.
Uses in-memory SQLite so tests never touch the real database.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db.base import Base, get_db

# Single in-memory engine shared across all tests
engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
def client():
    """Create test client with fresh database tables."""
    Base.metadata.create_all(bind=engine)
    yield TestClient(app)
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def auth_client(client):
    """Return (client, headers) with a registered and logged-in user."""
    client.post("/api/v1/auth/register", json={
        "email": "tester@example.com",
        "password": "password123",
        "date_of_birth": "2000-01-15",
        "user_type": "student"
    })
    resp = client.post("/api/v1/auth/login", data={
        "username": "tester@example.com",
        "password": "password123"
    })
    token = resp.json()["access_token"]
    return client, {"Authorization": f"Bearer {token}"}
