from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.logging import setup_logging, logger
from app.database.init_db import async_init_models
from app.api.routes import auth, github, projects, deployments, logs, monitoring, health

@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    logger.info("Initializing database models...")
    try:
        await async_init_models()
        logger.info("Database models initialized successfully.")
    except Exception as e:
        logger.warning(f"Database initialization deferred (DB might not be up yet): {e}")
    yield
    logger.info("Shutting down control plane backend...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="NexDeploy Control Plane API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(github.router)
app.include_router(projects.router)
app.include_router(deployments.router)
app.include_router(logs.router)
app.include_router(monitoring.router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
