import uuid
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User

bearer = HTTPBearer(auto_error=False)


async def user_from_token(db: AsyncSession, token: str, expected_type: str) -> Optional[User]:
    """The active user a valid, unrevoked token belongs to, else None."""
    try:
        payload = decode_token(token)
        if payload.get("type") != expected_type:
            return None
        user = await db.get(User, uuid.UUID(str(payload.get("sub"))))
    except ValueError:
        return None
    if user is None or not user.is_active or payload.get("ver") != user.token_version:
        return None
    return user


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    user = await user_from_token(db, credentials.credentials, "access") if credentials else None
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Operation requires administrator privileges")
    return current_user
