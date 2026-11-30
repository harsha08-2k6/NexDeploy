import secrets
import json
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from app.database.connection import get_db
from app.dependencies import get_current_agent
from app.models.deployment import DeploymentAgent, DeploymentJob, Deployment, DeploymentLog
from app.models.project import Project
from app.core.config import settings
from app.core.security import hash_token, decrypt_value
from app.schemas.deployment import (
    AgentRegisterRequest, AgentRegisterResponse,
    AgentHeartbeatRequest, JobClaimResponse, JobStatusUpdateRequest,
    DeploymentLogCreate
)
from app.repositories.deployment_repository import DeploymentRepository

router = APIRouter(prefix="/agent", tags=["Deployment Agent"])

@router.post("/register", response_model=AgentRegisterResponse)
async def register_agent(req: AgentRegisterRequest, db = Depends(get_db)):
    if req.shared_secret != settings.AGENT_SHARED_SECRET:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid shared secret")

    raw_token = secrets.token_hex(32)
    token_hash = hash_token(raw_token)

    agent = DeploymentAgent(
        agent_name=req.agent_name,
        agent_token_hash=token_hash,
        status="ACTIVE",
        last_heartbeat=datetime.now(timezone.utc)
    )
    db.add(agent)
    await db.commit()
    await db.refresh(agent)

    return AgentRegisterResponse(
        agent_id=agent.id,
        agent_token=raw_token,
        message="Agent registered successfully."
    )

@router.post("/heartbeat")
async def agent_heartbeat(agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    agent.last_heartbeat = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "ok", "timestamp": agent.last_heartbeat}

@router.get("/jobs")
async def get_pending_jobs(agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    dep_repo = DeploymentRepository(db)
    job = await dep_repo.get_pending_job()
    if not job:
        return {"has_job": False}

    return {
        "has_job": True,
        "job_id": job.id,
        "job_type": job.job_type,
        "deployment_id": job.deployment_id
    }

@router.post("/jobs/{job_id}/claim", response_model=JobClaimResponse)
async def claim_job(job_id: str, agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    dep_repo = DeploymentRepository(db)
    job = await dep_repo.get_job_by_id(job_id)
    if not job or job.status != "PENDING":
        raise HTTPException(status_code=400, detail="Job not available for claiming")

    job.status = "CLAIMED"
    job.assigned_agent_id = agent.id
    job.claimed_at = datetime.now(timezone.utc)
    await db.commit()

    # Load project config & env vars
    project = job.project
    config = project.config
    env_vars = {}
    if config and config.environment_variables:
        try:
            decrypted = decrypt_value(config.environment_variables)
            env_vars = json.loads(decrypted) if decrypted else {}
        except Exception:
            env_vars = {}

    return JobClaimResponse(
        job_id=job.id,
        job_type=job.job_type,
        deployment_id=job.deployment_id,
        project_id=project.id,
        project_name=project.project_name,
        docker_image=job.deployment.docker_image,
        application_port=config.application_port if config else (project.application_port or 3000),
        health_check_path=config.health_check_path if config else "/",
        env_vars=env_vars
    )

@router.post("/jobs/{job_id}/status")
async def update_job_status(job_id: str, req: JobStatusUpdateRequest, agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    dep_repo = DeploymentRepository(db)
    job = await dep_repo.get_job_by_id(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    dep = job.deployment
    project = job.project

    if req.status in ["HEALTH_CHECK", "DEPLOYING"]:
        dep.status = req.status
        project.status = req.status
    elif req.status == "SUCCESS":
        job.status = "COMPLETED"
        job.completed_at = datetime.now(timezone.utc)
        dep.status = "SUCCESS"
        dep.completed_at = datetime.now(timezone.utc)
        dep.deployment_url = req.deployment_url
        project.status = "RUNNING"
        project.deployment_url = req.deployment_url
        if req.assigned_port:
            project.application_port = req.assigned_port
    elif req.status == "CANCELLED":
        job.status = "COMPLETED"
        job.completed_at = datetime.now(timezone.utc)
        project.status = "STOPPED"
        project.deployment_url = None
    elif req.status == "FAILED":
        job.status = "FAILED"
        job.completed_at = datetime.now(timezone.utc)
        dep.status = "FAILED"
        dep.completed_at = datetime.now(timezone.utc)
        project.status = "FAILED"
        if req.error_message:
            await dep_repo.add_log(DeploymentLog(
                deployment_id=dep.id,
                log_type="DEPLOYMENT",
                log_level="ERROR",
                message=f"Deployment failure: {req.error_message}"
            ))

    await db.commit()
    return {"message": "Status updated successfully"}

@router.post("/jobs/{job_id}/logs")
async def submit_job_logs(job_id: str, req: DeploymentLogCreate, agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    dep_repo = DeploymentRepository(db)
    job = await dep_repo.get_job_by_id(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    log = DeploymentLog(
        deployment_id=job.deployment_id,
        log_type=req.log_type,
        log_level=req.log_level,
        message=req.message
    )
    await dep_repo.add_log(log)
    return {"status": "recorded"}

