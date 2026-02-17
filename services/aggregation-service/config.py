from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    cors_origins: list[str] = ["*"]
    status_service_url: str = "http://localhost:8002"
    prometheus_url: str = "http://localhost:9090"
    # Jira optional
    jira_url: str = ""
    jira_token: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
