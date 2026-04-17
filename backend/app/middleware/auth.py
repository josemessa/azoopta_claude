"""JWT authentication middleware and dependencies."""

from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.config import get_settings
from app.database import get_db

settings = get_settings()

# HTTP Bearer security scheme
security = HTTPBearer()


class TokenPayload:
    """Token payload schema."""

    def __init__(self, user_id: str, role: str, entity_id: Optional[str] = None):
        self.user_id = user_id
        self.role = role
        self.entity_id = entity_id


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> TokenPayload:
    """Extract and validate user from JWT token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        token = credentials.credentials
        payload = jwt.decode(
            token,
            settings.ACCESS_TOKEN_SECRET,
            algorithms=[settings.ACCESS_TOKEN_ALGORITHM],
        )
        user_id: str = payload.get("user_id")
        role: str = payload.get("role")
        entity_id: Optional[str] = payload.get("entity_id")

        if user_id is None or role is None:
            raise credentials_exception

        return TokenPayload(user_id=user_id, role=role, entity_id=entity_id)
    except JWTError:
        raise credentials_exception


async def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(
        HTTPBearer(auto_error=False)
    ),
) -> Optional[TokenPayload]:
    """Extract user from JWT token if present, otherwise return None."""
    if credentials is None:
        return None

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.ACCESS_TOKEN_SECRET,
            algorithms=[settings.ACCESS_TOKEN_ALGORITHM],
        )
        user_id: str = payload.get("user_id")
        role: str = payload.get("role")
        entity_id: Optional[str] = payload.get("entity_id")

        if user_id is None or role is None:
            return None

        return TokenPayload(user_id=user_id, role=role, entity_id=entity_id)
    except JWTError:
        return None
