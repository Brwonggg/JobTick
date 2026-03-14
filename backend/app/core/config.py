"""
Application configuration settings.
"""
from typing import List, Union
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Application
    APP_NAME: str = "JobTick"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Database
    DATABASE_URL: str

    # Security
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # OpenAI
    OPENAI_API_KEY: str
    OPENAI_MODEL: str = "gpt-4"
    OPENAI_MODEL_CHEAP: str = "gpt-3.5-turbo"

    # Supabase (optional)
    SUPABASE_URL: str = ""
    SUPABASE_KEY: str = ""
    SUPABASE_SERVICE_KEY: str = ""

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # File Storage
    UPLOAD_DIR: str = "./uploads"
    MAX_FILE_SIZE: int = 10485760  # 10MB

    # CORS
    ALLOWED_ORIGINS: Union[List[str], str] = "http://localhost:3000,http://localhost:3001,http://localhost:19006,http://localhost:19000"

    @field_validator('ALLOWED_ORIGINS', mode='before')
    @classmethod
    def parse_cors_origins(cls, v):
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(',')]
        return v

    # Admin
    ADMIN_EMAILS: str = ""  # Comma-separated list of admin email addresses

    # Rate Limiting
    RATE_LIMIT_FREE_TIER: int = 5
    RATE_LIMIT_PREMIUM_TIER: int = 50

    # Job Aggregation
    JOB_AGGREGATION_INTERVAL: int = 3600

    # Adzuna API (for job aggregation)
    ADZUNA_API_ID: str = ""
    ADZUNA_API_KEY: str = ""

    # Apollo.io API (for real company contacts)
    APOLLO_API_KEY: str = ""

    # Hunter.io API (for email lookup, optional)
    HUNTER_API_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
