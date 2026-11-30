import os
from pydantic_settings import BaseSettings

class AgentConfig(BaseSettings):
    BACKEND_URL: str = "http://localhost:8000"
    AGENT_NAME: str = "local-windows-agent-1"
    AGENT_SHARED_SECRET: str = "default_agent_secret_key_for_local_dev_123456"
    AGENT_TOKEN: str = ""
    POLL_INTERVAL_SECONDS: int = 3
    HEARTBEAT_INTERVAL_SECONDS: int = 15
    PORT_RANGE_START: int = 3100
    PORT_RANGE_END: int = 3200
    DOCKER_HOST: str = "" # Uses local Docker daemon by default

    class Config:
        env_file = ".env"
        extra = "allow"

config = AgentConfig()
