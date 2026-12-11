from app.auth import get_current_uid
from app.config import Settings


def register(client):
    return client.post(
        "/api/v1/auth/register",
        json={
            "fullName": "  Test User ",
            "username": "Test_User",
            "email": "TEST@example.com",
            "password": "secure-passphrase",
        },
    )


def test_registration_allows_immediate_login_without_email_delivery(
    client, monkeypatch
):
    settings = Settings(
        auth_token_secret="test-secret-with-more-than-32-characters",
    )
    monkeypatch.setattr("app.routes.auth.get_settings", lambda: settings)
    monkeypatch.setattr("app.auth.get_settings", lambda: settings)

    response = register(client)
    assert response.status_code == 201
    assert response.json()["message"] == "Account created. You can now sign in."

    login = client.post(
        "/api/v1/auth/login",
        json={"username": "test_user", "password": "secure-passphrase"},
    )
    assert login.status_code == 200
    assert login.json()["user"]["username"] == "test_user"


def test_login_issues_token_for_account(client, monkeypatch):
    response = register(client)
    assert response.status_code == 201

    settings = Settings(
        auth_token_secret="test-secret-with-more-than-32-characters",
    )
    monkeypatch.setattr("app.routes.auth.get_settings", lambda: settings)
    monkeypatch.setattr("app.auth.get_settings", lambda: settings)

    login = client.post(
        "/api/v1/auth/login",
        json={"username": "test_user", "password": "secure-passphrase"},
    )
    assert login.status_code == 200
    access_token = login.json()["accessToken"]
    client.app.dependency_overrides.pop(get_current_uid)
    protected = client.get(
        "/api/v1/deposits",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert protected.status_code == 200

    assert client.post(
        "/api/v1/auth/login",
        json={"username": "test_user", "password": "incorrect-password"},
    ).status_code == 401


def test_registration_normalizes_unique_username_and_email(client):
    first = register(client)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/v1/auth/register",
        json={
            "fullName": "Another User",
            "username": "test_user",
            "email": "different@example.com",
            "password": "secure-passphrase",
        },
    )
    assert duplicate.status_code == 409
