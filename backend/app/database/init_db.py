from app.database.connection import engine, Base
# Import all models so Base has them registered
from app.models.user import User
from app.models.project import Project
from app.models.deployment import Deployment, DeploymentJob, DeploymentAgent, DeploymentLog
from app.models.deployment_config import DeploymentConfig

def init_models():
    """Create all tables synchronously."""
    Base.metadata.create_all(bind=engine)

async def async_init_models():
    """Async wrapper for startup lifespan."""
    import asyncio
    from concurrent.futures import ThreadPoolExecutor
    loop = asyncio.get_event_loop()
    with ThreadPoolExecutor() as pool:
        await loop.run_in_executor(pool, init_models)
