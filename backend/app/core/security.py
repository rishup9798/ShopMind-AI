from datetime import datetime, timedelta, timezone
import uuid

import bcrypt
import jwt

from app.core.config import settings


def hash_password(password: str) -> str:
    # bcrypt only uses the first 72 bytes
    return bcrypt.hashpw(password.encode("utf-8")[:72], bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8")[:72], hashed.encode("utf-8"))
    except ValueError:
        return False


def _create_token(user, token_type: str, lifetime: timedelta) -> str:
    claims = {
        "sub": str(user.id),
        "ver": user.token_version,
        "type": token_type,
        "jti": uuid.uuid4().hex,
        "exp": datetime.now(timezone.utc) + lifetime,
    }
    return jwt.encode(claims, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_access_token(user) -> str:
    return _create_token(user, "access", timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))


def create_refresh_token(user) -> str:
    return _create_token(user, "refresh", timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS))


# Symmetric algorithms only: the key is a shared secret, never a public key
ALLOWED_ALGORITHMS = {"HS256", "HS384", "HS512"}
if settings.ALGORITHM not in ALLOWED_ALGORITHMS:
    raise RuntimeError(f"ALGORITHM must be one of {sorted(ALLOWED_ALGORITHMS)}")


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except jwt.PyJWTError as e:
        raise ValueError(f"Invalid token: {e}")
