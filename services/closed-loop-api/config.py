"""Configuration via environment; externalized for enterprise deployment."""
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://pn360:pn360@localhost:5432/pn360"
    redis_url: str = "redis://localhost:6379/0"
    cors_origins: list[str] = ["*"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
