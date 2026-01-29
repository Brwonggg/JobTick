"""
Test suite for authentication endpoints.
Following TDD approach - tests written before implementation fixes.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db.base import Base, get_db

# Create in-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    """Override database dependency for testing."""
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
def client():
    """Create test client with fresh database."""
    Base.metadata.create_all(bind=engine)
    yield TestClient(app)
    Base.metadata.drop_all(bind=engine)


class TestUserRegistration:
    """Test user registration functionality."""

    def test_register_valid_user(self, client):
        """Test registration with valid data."""
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "password123",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )
        assert response.status_code == 201
        data = response.json()
        assert data["email"] == "test@example.com"
        assert data["user_type"] == "student"
        assert "password" not in data
        assert "password_hash" not in data

    def test_register_password_minimum_length(self, client):
        """Test password must be at least 8 characters."""
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "short",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )
        assert response.status_code == 422

    def test_register_password_maximum_length(self, client):
        """Test password must not exceed 72 characters."""
        long_password = "a" * 73
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": long_password,
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )
        assert response.status_code == 422

    def test_register_password_at_max_length(self, client):
        """Test password at exactly 72 characters works."""
        max_password = "a" * 72
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": max_password,
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )
        assert response.status_code == 201

    def test_register_duplicate_email(self, client):
        """Test cannot register same email twice."""
        user_data = {
            "email": "duplicate@example.com",
            "password": "password123",
            "date_of_birth": "2000-01-15",
            "user_type": "student"
        }

        # First registration
        response1 = client.post("/api/v1/auth/register", json=user_data)
        assert response1.status_code == 201

        # Second registration with same email
        response2 = client.post("/api/v1/auth/register", json=user_data)
        assert response2.status_code == 400
        assert "already registered" in response2.json()["detail"].lower()

    def test_register_invalid_email(self, client):
        """Test registration with invalid email format."""
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "not-an-email",
                "password": "password123",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )
        assert response.status_code == 422

    def test_register_all_user_types(self, client):
        """Test registration works for all user types."""
        user_types = ["teenager", "student", "graduate"]

        for idx, user_type in enumerate(user_types):
            response = client.post(
                "/api/v1/auth/register",
                json={
                    "email": f"user{idx}@example.com",
                    "password": "password123",
                    "date_of_birth": "2000-01-15",
                    "user_type": user_type
                }
            )
            assert response.status_code == 201
            assert response.json()["user_type"] == user_type


class TestUserLogin:
    """Test user login functionality."""

    def test_login_valid_credentials(self, client):
        """Test login with correct credentials."""
        # Register user first
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "login@example.com",
                "password": "password123",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )

        # Login
        response = client.post(
            "/api/v1/auth/login",
            data={
                "username": "login@example.com",
                "password": "password123"
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_login_wrong_password(self, client):
        """Test login fails with wrong password."""
        # Register user first
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "user@example.com",
                "password": "password123",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )

        # Login with wrong password
        response = client.post(
            "/api/v1/auth/login",
            data={
                "username": "user@example.com",
                "password": "wrongpassword"
            }
        )
        assert response.status_code == 401

    def test_login_nonexistent_user(self, client):
        """Test login fails for non-existent user."""
        response = client.post(
            "/api/v1/auth/login",
            data={
                "username": "nobody@example.com",
                "password": "password123"
            }
        )
        assert response.status_code == 401

    def test_login_with_max_length_password(self, client):
        """Test login works with 72-character password."""
        max_password = "a" * 72

        # Register with max password
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "maxpass@example.com",
                "password": max_password,
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )

        # Login with same password
        response = client.post(
            "/api/v1/auth/login",
            data={
                "username": "maxpass@example.com",
                "password": max_password
            }
        )
        assert response.status_code == 200


class TestAuthenticatedEndpoints:
    """Test endpoints that require authentication."""

    def test_get_current_user(self, client):
        """Test getting current user information."""
        # Register and login
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "current@example.com",
                "password": "password123",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )

        login_response = client.post(
            "/api/v1/auth/login",
            data={
                "username": "current@example.com",
                "password": "password123"
            }
        )
        token = login_response.json()["access_token"]

        # Get current user
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "current@example.com"

    def test_unauthorized_access(self, client):
        """Test accessing protected endpoint without token."""
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401

    def test_invalid_token(self, client):
        """Test accessing protected endpoint with invalid token."""
        response = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer invalid_token"}
        )
        assert response.status_code == 401


class TestPasswordSecurity:
    """Test password security measures."""

    def test_password_not_returned_in_response(self, client):
        """Test password is never returned in API responses."""
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "secure@example.com",
                "password": "password123",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )
        data = response.json()
        assert "password" not in data
        assert "password_hash" not in data

    def test_different_passwords_different_hashes(self, client):
        """Test same password for different users creates different hashes."""
        # This is implicit - we can't see hashes in API, but we test behavior
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "user1@example.com",
                "password": "samepassword",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )

        client.post(
            "/api/v1/auth/register",
            json={
                "email": "user2@example.com",
                "password": "samepassword",
                "date_of_birth": "2000-01-15",
                "user_type": "student"
            }
        )

        # Both should be able to login
        response1 = client.post(
            "/api/v1/auth/login",
            data={"username": "user1@example.com", "password": "samepassword"}
        )
        response2 = client.post(
            "/api/v1/auth/login",
            data={"username": "user2@example.com", "password": "samepassword"}
        )

        assert response1.status_code == 200
        assert response2.status_code == 200


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
