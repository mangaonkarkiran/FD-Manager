from datetime import datetime, timedelta, timezone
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
from app.models import UserAccount
from app.schemas import LoginRequest, RegisterRequest


router = APIRouter(prefix="/auth", tags=["authentication"])
DbSession = Annotated[Session, Depends(get_db)]
password_hash = PasswordHash.recommended()
dummy_password_hash = password_hash.hash("not-a-real-user-password")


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

    user = UserAccount(
        id=str(uuid4()),
        full_name=payload.full_name,
        username=payload.username,
        email=payload.email,
        password_hash=password_hash.hash(payload.password),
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
    session.commit()

    return {"message": "Account created. You can now sign in."}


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
