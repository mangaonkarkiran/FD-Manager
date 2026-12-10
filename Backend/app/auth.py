from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import UserAccount


bearer_scheme = HTTPBearer(auto_error=False)
DbSession = Annotated[Session, Depends(get_db)]


def get_current_uid(
    credentials_header: Annotated[
        HTTPAuthorizationCredentials | None, Depends(bearer_scheme)
    ],
    session: DbSession,
) -> str:
    if credentials_header is None or credentials_header.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    secret = get_settings().auth_token_secret
    if len(secret) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication token signing is not configured securely.",
        )

    try:
        claims = jwt.decode(
            credentials_header.credentials,
            secret,
            algorithms=["HS256"],
            options={"require": ["sub", "exp", "iat", "ver"]},
        )
    except jwt.InvalidTokenError as error:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The authentication token is invalid or expired.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from error

    user_id = claims.get("sub")
    token_version = claims.get("ver")
    if not isinstance(user_id, str) or not isinstance(token_version, int):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The authentication token does not contain a valid user.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = session.scalar(select(UserAccount).where(UserAccount.id == user_id))
    if (
        user is None
        or not user.email_verified
        or user.token_version != token_version
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The authentication token is no longer valid.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user.id
