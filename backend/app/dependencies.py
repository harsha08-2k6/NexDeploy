from typing import Optional
from fastapi import Depends, HTTPException, status, Request
from sqlalchemy import select
from app.database.connection import get_db
from app.core.security import decode_access_token, hash_token
from app.repositories.user_repository import UserRepository
from app.models.user import User
from app.models.deployment import DeploymentAgent

async def get_current_user(
    request: Request,
    db=Depends(get_db)
) -> User:
    token = None
    cookie_token = request.cookies.get("access_token")
    if cookie_token:
        token = cookie_token
    else:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    repo = UserRepository(db)
    user = await repo.get_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    return user

async def get_current_agent(
    request: Request,
    db=Depends(get_db)
) -> DeploymentAgent:
    auth_header = request.headers.get("X-Agent-Token") or request.headers.get("Authorization")
    if not auth_header:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing agent token")

    token = auth_header.replace("Bearer ", "").strip()
    token_hash = hash_token(token)

    result = await db.execute(select(DeploymentAgent).where(DeploymentAgent.agent_token_hash == token_hash))
    agent = result.scalars().first()
    if not agent or agent.status != "ACTIVE":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized agent")
    return agent
