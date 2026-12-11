from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, user_from_token
from app.core.security import create_access_token, create_refresh_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import AccessTokenResponse, LoginRequest, RefreshRequest, RegisterRequest
from app.schemas.user import UserResponse, UserUpdate

router = APIRouter()


def _session(user: User) -> dict:
    return {
        "access_token": create_access_token(user),
        "refresh_token": create_refresh_token(user),
        "token_type": "bearer",
        "user": UserResponse.model_validate(user).model_dump(mode="json"),
    }


async def _by_email(db: AsyncSession, email: str):
    return (await db.execute(select(User).where(func.lower(User.email) == email.lower()))).scalar_one_or_none()


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    if await _by_email(db, payload.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(email=payload.email.lower(), hashed_password=hash_password(payload.password),
                full_name=payload.full_name, role="customer")  # role is never taken from input
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return _session(user)


@router.post("/login", response_model=dict)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await _by_email(db, payload.email)
    if not user or not user.is_active or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return _session(user)


@router.post("/refresh", response_model=AccessTokenResponse)
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    user = await user_from_token(db, payload.refresh_token, "refresh")
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
    return {"access_token": create_access_token(user), "token_type": "bearer"}


@router.post("/logout", status_code=204)
async def logout(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Revokes every token issued to this user (all devices)."""
    current_user.token_version += 1
    db.add(current_user)
    await db.commit()


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=UserResponse)
async def update_me(payload: UserUpdate, current_user: User = Depends(get_current_user),
                    db: AsyncSession = Depends(get_db)):
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(current_user, field, value)
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)
    return current_user
