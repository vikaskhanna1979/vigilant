"""Configuration for closed-loop executor."""
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    closed_loop_api_url: str = "http://localhost:8000"
    fault_api_url: str = "http://localhost:8001"
    status_service_url: str = "http://localhost:8004"
    aggregation_service_url: str = "http://localhost:8006"
    poll_interval_seconds: int = 30

    class Config:
        env_file = ".env"


settings = Settings()
