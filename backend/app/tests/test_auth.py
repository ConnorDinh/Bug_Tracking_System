"""Registration and login behavior."""


def test_register_creates_reporter_and_ignores_client_role(client):
    response = client.post(
        "/auth/register",
        json={
            "name": "New User",
            "email": "newuser@example.com",
            "password": "password123",
            "role": "admin",
        },
    )
    assert response.status_code == 201, response.text
    assert "access_token" in response.json()

    me = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {response.json()['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["role"] == "reporter"


def test_register_duplicate_email_rejected(client):
    payload = {"name": "Dup", "email": "dup@example.com", "password": "password123"}
    first = client.post("/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/auth/register", json=payload)
    assert second.status_code == 400


def test_login_success_returns_token(client, reporter):
    response = client.post(
        "/auth/login",
        json={"email": reporter.email, "password": "password123"},
    )
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_wrong_password_rejected(client, reporter):
    response = client.post(
        "/auth/login",
        json={"email": reporter.email, "password": "wrong-password"},
    )
    assert response.status_code == 401


def test_login_unknown_email_rejected(client):
    response = client.post(
        "/auth/login",
        json={"email": "nobody@example.com", "password": "password123"},
    )
    assert response.status_code == 401


def test_protected_endpoint_rejects_missing_token(client):
    response = client.get("/auth/me")
    assert response.status_code == 401


def test_protected_endpoint_rejects_malformed_token(client):
    response = client.get("/auth/me", headers={"Authorization": "Bearer not-a-real-token"})
    assert response.status_code == 401
