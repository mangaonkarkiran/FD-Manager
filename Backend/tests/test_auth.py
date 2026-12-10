from urllib.parse import parse_qs, urlparse

from app.auth import get_current_uid
from app.config import Settings


def register(client, monkeypatch):
    verification_links = []
    monkeypatch.setattr(
        "app.routes.auth.send_verification_email",
        lambda recipient, link: verification_links.append(link),
    )
    response = client.post(
        "/api/v1/auth/register",
        json={
            "fullName": "  Test User ",
            "username": "Test_User",
            "email": "TEST@example.com",
            "password": "secure-passphrase",
        },
    )
    return response, verification_links


def test_registration_requires_email_verification_before_login(
    client, monkeypatch
):
    response, links = register(client, monkeypatch)

    assert response.status_code == 201
    assert len(links) == 1
    assert response.json()["message"]

    login = client.post(
        "/api/v1/auth/login",
        json={"username": "test_user", "password": "secure-passphrase"},
    )
    assert login.status_code == 403

    token = parse_qs(urlparse(links[0]).query)["token"][0]
    verified = client.get("/api/v1/auth/verify-email", params={"token": token})
    assert verified.status_code == 200
    assert verified.json()["message"] == "Email verified. You can now sign in."


def test_login_issues_token_for_account_and_password_reset_revokes_it(
    client, monkeypatch
):
    response, links = register(client, monkeypatch)
    assert response.status_code == 201
    verification_token = parse_qs(urlparse(links[0]).query)["token"][0]
    client.get("/api/v1/auth/verify-email", params={"token": verification_token})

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

    reset_links = []
    monkeypatch.setattr(
        "app.routes.auth.send_password_reset_email",
        lambda recipient, link: reset_links.append(link),
    )
    requested = client.post(
        "/api/v1/auth/password-reset/request",
        json={"email": "test@example.com"},
    )
    assert requested.status_code == 200
    reset_token = parse_qs(urlparse(reset_links[0]).query)["token"][0]
    reset = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": reset_token, "password": "new-secure-passphrase"},
    )
    assert reset.status_code == 200

    revoked = client.get(
        "/api/v1/deposits",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert revoked.status_code == 401
    assert client.post(
        "/api/v1/auth/login",
        json={"username": "test_user", "password": "secure-passphrase"},
    ).status_code == 401
    assert client.post(
        "/api/v1/auth/login",
        json={"username": "test_user", "password": "new-secure-passphrase"},
    ).status_code == 200


def test_registration_normalizes_unique_username_and_email(client, monkeypatch):
    first, _ = register(client, monkeypatch)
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
