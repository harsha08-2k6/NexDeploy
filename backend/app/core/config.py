import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "NexDeploy"
    API_V1_STR: str = ""
    APP_ENV: str = "development"
    DEBUG: bool = True
    
    # Security
    SECRET_KEY: str = "change_this_to_a_super_secret_key_at_least_32_chars_long_12345"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 7 days
    ENCRYPTION_KEY: str = "wG5k3X8j7A2v9m1Z4q6L8p0S3d5F7h9J1k2L3M4N5O6="
    AGENT_SHARED_SECRET: str = "default_agent_secret_key_for_local_dev_123456"
    
    # URLs
    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_URL: str = "http://localhost:8000"
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:80"
    ]
    
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/nexdeploy"
    SYNC_DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/nexdeploy"
    
    # GitHub OAuth
    GITHUB_CLIENT_ID: str = ""
    GITHUB_CLIENT_SECRET: str = ""
    GITHUB_REDIRECT_URI: str = "http://localhost:8000/auth/github/callback"

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
