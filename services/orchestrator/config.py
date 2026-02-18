"""Configuration for orchestrator (A2A discover + invoke)."""
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Execution agent URLs for A2A discover and invoke (comma-separated)."""
    execution_agent_urls: str = "http://localhost:8007"
    trigger_timeout_seconds: int = 60

    class Config:
        env_file = ".env"

    def get_agent_urls(self) -> list[str]:
        return [u.strip() for u in self.execution_agent_urls.split(",") if u.strip()]


settings = Settings()
