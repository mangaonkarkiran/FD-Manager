import os
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


def _environment_file(environment: str) -> str:
    if environment == "development":
        return ".env.development"
    if environment == "production":
        return ".env.production"
    raise ValueError("APP_ENV must be either 'development' or 'production'.")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_environment_file(
            os.getenv("APP_ENV", "development").strip().lower()
        ),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "postgresql+psycopg://localhost:5432/fd_manager"
    cors_origins: str = "http://localhost:4200"
    auth_token_secret: str = ""
    auth_token_minutes: int = 60

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
