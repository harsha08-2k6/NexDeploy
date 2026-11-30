from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from typing import AsyncGenerator
import asyncio
from concurrent.futures import ThreadPoolExecutor

# Use sync psycopg2 engine
engine = create_engine(
    settings.SYNC_DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

_executor = ThreadPoolExecutor(max_workers=10)

class SyncToAsyncSession:
    """
    Thin wrapper that makes a sync SQLAlchemy Session usable in async FastAPI
    dependency injection, running blocking calls in a thread pool.
    """
    def __init__(self, session: Session):
        self._session = session

    # Proxy attribute access directly to the sync session
    def __getattr__(self, name):
        return getattr(self._session, name)

    async def execute(self, stmt, *args, **kwargs):
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            _executor, lambda: self._session.execute(stmt, *args, **kwargs)
        )

    async def commit(self):
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(_executor, self._session.commit)

    async def rollback(self):
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(_executor, self._session.rollback)

    async def refresh(self, instance):
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(_executor, lambda: self._session.refresh(instance))

    async def close(self):
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(_executor, self._session.close)

    async def flush(self):
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(_executor, self._session.flush)

    def add(self, instance):
        self._session.add(instance)

    def delete(self, instance):
        self._session.delete(instance)

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        if exc_type:
            await self.rollback()
        await self.close()


async def get_db():
    sync_session = SessionLocal()
    db = SyncToAsyncSession(sync_session)
    try:
        yield db
    except Exception:
        await db.rollback()
        raise
    finally:
        await db.close()
