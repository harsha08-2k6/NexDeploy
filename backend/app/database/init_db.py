from sqlalchemy import text
from app.database.connection import engine, Base
# Import all models so Base has them registered
from app.models.user import User
from app.models.project import Project
from app.models.deployment import Deployment, DeploymentJob, DeploymentAgent, DeploymentLog, ContainerMetric
from app.models.deployment_config import DeploymentConfig

_SAFE_COLUMN_MIGRATIONS = [
    # deployments table additions
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS trigger_source VARCHAR(50) NOT NULL DEFAULT 'MANUAL'",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS container_id VARCHAR(100)",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS allocated_port INTEGER",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS health_check_result VARCHAR(50)",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS failure_stage VARCHAR(50)",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS failure_category VARCHAR(80)",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS failure_message TEXT",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS suggested_fix TEXT",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS rollback_source_id VARCHAR(36)",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS vulnerability_status VARCHAR(40)",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS vulnerability_summary TEXT",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS build_started_at TIMESTAMPTZ",
    "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS build_completed_at TIMESTAMPTZ",
    # deployment_jobs table additions
    "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS max_retries INTEGER NOT NULL DEFAULT 2",
    "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS lease_expires_at TIMESTAMPTZ",
    "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128)",
    "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS last_error TEXT",
    # deployment_agents table additions
    "ALTER TABLE deployment_agents ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ",
    "ALTER TABLE deployment_agents ADD COLUMN IF NOT EXISTS token_rotated_at TIMESTAMPTZ",
]

def init_models():
    """Create missing tables and safely add new columns without dropping existing data."""
    Base.metadata.create_all(bind=engine)
    if engine.dialect.name == "postgresql":
        with engine.begin() as conn:
            for stmt in _SAFE_COLUMN_MIGRATIONS:
                conn.execute(text(stmt))

async def async_init_models():
    """Async wrapper for startup lifespan."""
    import asyncio
    from concurrent.futures import ThreadPoolExecutor
    loop = asyncio.get_event_loop()
    with ThreadPoolExecutor() as pool:
        await loop.run_in_executor(pool, init_models)
