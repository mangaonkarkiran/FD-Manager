from datetime import datetime, timedelta, timezone
from hashlib import sha256
import secrets
from typing import Annotated
from uuid import uuid4

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from pwdlib import PasswordHash

from app.config import get_settings
from app.database import get_db
from app.email import send_password_reset_email, send_verification_email
from app.models import UserAccount
from app.schemas import (
    LoginRequest,
    PasswordResetConfirm,
    PasswordResetRequest,
    RegisterRequest,
)


router = APIRouter(prefix="/auth", tags=["authentication"])
DbSession = Annotated[Session, Depends(get_db)]
password_hash = PasswordHash.recommended()
dummy_password_hash = password_hash.hash("not-a-real-user-password")
VERIFICATION_LIFETIME = timedelta(hours=24)
RESET_LIFETIME = timedelta(hours=1)


def _token_digest(token: str) -> str:
    return sha256(token.encode("utf-8")).hexdigest()


def _is_expired(expires_at: datetime | None, now: datetime) -> bool:
    if expires_at is None:
        return True
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return expires_at <= now


def _frontend_link(path: str, token: str) -> str:
    base_url = get_settings().frontend_base_url.rstrip("/")
    return f"{base_url}/{path}?token={token}"


def _create_access_token(user: UserAccount) -> tuple[str, int]:
    settings = get_settings()
    if len(settings.auth_token_secret) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication token signing is not configured securely.",
        )

    expires_in = settings.auth_token_minutes * 60
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {
            "sub": user.id,
            "ver": user.token_version,
            "name": user.full_name,
            "username": user.username,
            "iat": now,
            "exp": now + timedelta(seconds=expires_in),
        },
        settings.auth_token_secret,
        algorithm="HS256",
    )
    return token, expires_in


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, session: DbSession) -> dict[str, str]:
    existing = session.scalar(
        select(UserAccount.id).where(
            or_(
                UserAccount.username == payload.username,
                UserAccount.email == payload.email,
            )
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That username or email is already registered.",
        )

    raw_token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    user = UserAccount(
        id=str(uuid4()),
        full_name=payload.full_name,
        username=payload.username,
        email=payload.email,
        password_hash=password_hash.hash(payload.password),
        email_verification_token_hash=_token_digest(raw_token),
        email_verification_expires_at=now + VERIFICATION_LIFETIME,
    )
    session.add(user)
    try:
        session.flush()
    except IntegrityError as error:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That username or email is already registered.",
        ) from error
    send_verification_email(user.email, _frontend_link("verify-email", raw_token))
    session.commit()

    return {"message": "Check your email for an account verification link."}


@router.get("/verify-email")
def verify_email(
    token: str, session: DbSession
) -> dict[str, str]:
    now = datetime.now(timezone.utc)
    user = session.scalar(
        select(UserAccount).where(
            UserAccount.email_verification_token_hash == _token_digest(token)
        )
    )
    if user is None or _is_expired(user.email_verification_expires_at, now):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This verification link is invalid or expired. Register again or request a new link.",
        )

    user.email_verified = True
    user.email_verification_token_hash = None
    user.email_verification_expires_at = None
    session.commit()
    return {"message": "Email verified. You can now sign in."}


@router.post("/login")
def login(
    payload: LoginRequest, session: DbSession
) -> dict[str, object]:
    user = session.scalar(
        select(UserAccount).where(UserAccount.username == payload.username)
    )
    stored_hash = user.password_hash if user is not None else dummy_password_hash
    if not password_hash.verify(payload.password, stored_hash) or user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username or password is incorrect.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verify your email before signing in.",
        )

    token, expires_in = _create_access_token(user)
    return {
        "accessToken": token,
        "tokenType": "bearer",
        "expiresIn": expires_in,
        "user": {
            "id": user.id,
            "fullName": user.full_name,
            "username": user.username,
        },
    }


@router.post("/password-reset/request")
def request_password_reset(
    payload: PasswordResetRequest, session: DbSession
) -> dict[str, str]:
    user = session.scalar(
        select(UserAccount).where(UserAccount.email == payload.email)
    )
    if user is not None and user.email_verified:
        raw_token = secrets.token_urlsafe(32)
        user.password_reset_token_hash = _token_digest(raw_token)
        user.password_reset_expires_at = datetime.now(timezone.utc) + RESET_LIFETIME
        session.commit()
        send_password_reset_email(
            user.email, _frontend_link("reset-password", raw_token)
        )
    return {"message": "If that verified email is registered, a reset link has been sent."}


@router.post("/password-reset/confirm")
def confirm_password_reset(
    payload: PasswordResetConfirm, session: DbSession
) -> dict[str, str]:
    now = datetime.now(timezone.utc)
    user = session.scalar(
        select(UserAccount).where(
            UserAccount.password_reset_token_hash == _token_digest(payload.token)
        )
    )
    if user is None or _is_expired(user.password_reset_expires_at, now):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or expired. Request a new one.",
        )

    user.password_hash = password_hash.hash(payload.password)
    user.token_version += 1
    user.password_reset_token_hash = None
    user.password_reset_expires_at = None
    session.commit()
    return {"message": "Password reset. You can now sign in."}
