import logging
import secrets
from decimal import Decimal
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
log = logging.getLogger("shopmind")

DEFAULT_ADMIN_PASSWORD = "admin123"
DEFAULT_CUSTOMER_PASSWORD = "password123"


class Settings(BaseSettings):
    # Reads <repo>/.env and then backend/.env (later wins). Real environment variables win over both.
    model_config = SettingsConfigDict(
        env_file=(BACKEND_DIR.parent / ".env", BACKEND_DIR / ".env"), extra="ignore"
    )

    DATABASE_URL: str = f"sqlite+aiosqlite:///{(BACKEND_DIR / 'shopmind.db').as_posix()}"
    ENVIRONMENT: str = "development"

    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    FRONTEND_URL: str = "http://localhost:5173"
    CORS_ORIGINS: str = ""  # extra comma-separated origins

    DEMO_MODE: bool = True
    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = ""
    LLM_MODEL: str = "gpt-4o-mini"
    LLM_TIMEOUT_SECONDS: int = 90

    SEED_ADMIN_PASSWORD: str = DEFAULT_ADMIN_PASSWORD
    SEED_CUSTOMER_PASSWORD: str = DEFAULT_CUSTOMER_PASSWORD

    TAX_RATE: Decimal = Decimal("0.08")
    FREE_SHIPPING_OVER: Decimal = Decimal("100.00")
    SHIPPING_FEE: Decimal = Decimal("15.00")

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"

    @property
    def is_demo_mode(self) -> bool:
        """Deterministic agents. Genuine LLM execution needs DEMO_MODE=false AND an API key."""
        return self.DEMO_MODE or not self.OPENAI_API_KEY

    @property
    def cors_origins(self) -> List[str]:
        origins = [self.FRONTEND_URL, *self.CORS_ORIGINS.split(",")]
        if not self.is_production:
            origins += ["http://localhost:5173", "http://127.0.0.1:5173"]
        return sorted({o.strip().rstrip("/") for o in origins if o.strip() and o.strip() != "*"})

    @property
    def show_demo_logins(self) -> bool:
        return (
            not self.is_production
            and self.SEED_ADMIN_PASSWORD == DEFAULT_ADMIN_PASSWORD
            and self.SEED_CUSTOMER_PASSWORD == DEFAULT_CUSTOMER_PASSWORD
        )


def _resolve_secret(s: Settings) -> None:
    weak = len(s.SECRET_KEY) < 32 or s.SECRET_KEY.startswith(("your-", "change-me", "shopmind-super"))
    if not weak:
        return
    if s.is_production:
        raise RuntimeError("SECRET_KEY must be set to a random value of at least 32 characters in production.")
    s.SECRET_KEY = secrets.token_urlsafe(48)
    log.warning("SECRET_KEY not set: using a random per-process key. Logins will not survive a restart.")


settings = Settings()
_resolve_secret(settings)
