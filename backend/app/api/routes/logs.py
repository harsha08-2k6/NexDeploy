import secrets
import json
from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from app.database.connection import get_db
from app.dependencies import get_current_agent, get_current_user
from app.models.user import User
from app.models.deployment import DeploymentAgent, DeploymentLog, ContainerMetric
from app.core.config import settings
from app.core.security import hash_token, decrypt_value
from app.schemas.deployment import (
    AgentRegisterRequest, AgentRegisterResponse,
    AgentInfoResponse, AgentRotateResponse,
    JobClaimResponse, JobStatusUpdateRequest,
    DeploymentLogCreate, ContainerMetricCreate
)
from app.repositories.deployment_repository import DeploymentRepository, LEASE_DURATION_SECONDS
from app.services.diagnostics_service import classify_failure, is_transient_failure

router = APIRouter(prefix="/agent", tags=["Deployment Agent"])

@router.post("/register", response_model=AgentRegisterResponse)
async def register_agent(req: AgentRegisterRequest, db = Depends(get_db)):
    if not secrets.compare_digest(req.shared_secret, settings.AGENT_SHARED_SECRET):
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
        message="Agent registered successfully. Store this token securely; it will not be shown again."
    )

@router.get("/agents", response_model=List[AgentInfoResponse])
async def list_agents(current_user: User = Depends(get_current_user), db = Depends(get_db)):
    result = await db.execute(select(DeploymentAgent).order_by(DeploymentAgent.created_at.desc()))
    return list(result.scalars().all())

@router.post("/agents/{agent_id}/rotate-token", response_model=AgentRotateResponse)
async def rotate_agent_token(agent_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    result = await db.execute(select(DeploymentAgent).where(DeploymentAgent.id == agent_id))
    agent = result.scalars().first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.status == "REVOKED":
        raise HTTPException(status_code=400, detail="Cannot rotate token for a revoked agent")

    raw_token = secrets.token_hex(32)
    agent.agent_token_hash = hash_token(raw_token)
    agent.token_rotated_at = datetime.now(timezone.utc)
    await db.commit()

    return AgentRotateResponse(
        agent_id=agent.id,
        agent_token=raw_token,
        message="Agent token rotated. Update the agent configuration; this token is shown only once."
    )

@router.post("/agents/{agent_id}/revoke")
async def revoke_agent_token(agent_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    result = await db.execute(select(DeploymentAgent).where(DeploymentAgent.id == agent_id))
    agent = result.scalars().first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    agent.status = "REVOKED"
    agent.revoked_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": f"Agent {agent.agent_name} revoked."}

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
    job = await dep_repo.claim_job_atomically(job_id, agent.id)
    if not job:
        raise HTTPException(status_code=400, detail="Job not available for claiming or already claimed")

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
        env_vars=env_vars,
        retry_count=job.retry_count,
        max_retries=job.max_retries,
        lease_expires_at=job.lease_expires_at,
    )

@router.post("/jobs/{job_id}/status")
async def update_job_status(job_id: str, req: JobStatusUpdateRequest, agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    dep_repo = DeploymentRepository(db)
    job = await dep_repo.get_job_by_id(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if job.assigned_agent_id != agent.id:
        raise HTTPException(status_code=403, detail="Agent is not authorized to update this job")

    # Idempotency guard for terminal jobs
    if job.status in ["COMPLETED", "FAILED", "CANCELLED"]:
        return {"message": "Job already in terminal state", "status": job.status}

    now = datetime.now(timezone.utc)
    dep = job.deployment
    project = job.project

    # Extend lease on active progress updates
    if req.status in ["HEALTH_CHECK", "DEPLOYING"]:
        job.status = "RUNNING"
        job.lease_expires_at = now + timedelta(seconds=LEASE_DURATION_SECONDS)
        dep.status = req.status
        project.status = req.status
        if req.container_id:
            dep.container_id = req.container_id
        if req.assigned_port:
            dep.allocated_port = req.assigned_port
    elif req.status == "SUCCESS":
        job.status = "COMPLETED"
        job.completed_at = now
        dep.status = "SUCCESS"
        dep.completed_at = now
        dep.deployment_url = req.deployment_url
        dep.health_check_result = req.health_check_result or "PASSED"
        if req.container_id:
            dep.container_id = req.container_id
        if req.assigned_port:
            dep.allocated_port = req.assigned_port
            project.application_port = req.assigned_port
        project.status = "RUNNING"
        project.deployment_url = req.deployment_url
    elif req.status == "CANCELLED":
        job.status = "COMPLETED"
        job.completed_at = now
        project.status = "STOPPED"
        project.deployment_url = None
    elif req.status == "FAILED":
        stage, category, fix = classify_failure(
            req.error_message or "",
            explicit_category=req.failure_category,
            explicit_stage=req.failure_stage,
        )
        job.last_error = req.error_message
        dep.failure_stage = stage
        dep.failure_category = category
        dep.failure_message = req.error_message
        dep.suggested_fix = fix
        if stage == "HEALTH_CHECK":
            dep.health_check_result = "TIMEOUT" if category == "HEALTH_CHECK_TIMEOUT" else "FAILED"

        if is_transient_failure(category) and job.retry_count < job.max_retries:
            job.retry_count += 1
            job.status = "RETRYING"
            job.assigned_agent_id = None
            job.lease_expires_at = None
            dep.status = "RETRYING"
            project.status = "DEPLOYING"
            await dep_repo.add_log(DeploymentLog(
                deployment_id=dep.id,
                log_type="DEPLOYMENT",
                log_level="WARNING",
                message=f"Transient failure ({category}). Retrying job (attempt {job.retry_count}/{job.max_retries})."
            ))
        else:
            job.status = "FAILED"
            job.completed_at = now
            dep.status = "FAILED"
            dep.completed_at = now
            project.status = "FAILED"
            await dep_repo.add_log(DeploymentLog(
                deployment_id=dep.id,
                log_type="DEPLOYMENT",
                log_level="ERROR",
                message=f"[{category}] {req.error_message or 'Deployment failed.'}"
            ))

    await db.commit()
    return {"message": "Status updated successfully", "job_status": job.status}

@router.post("/jobs/{job_id}/logs")
async def submit_job_logs(job_id: str, req: DeploymentLogCreate, agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    dep_repo = DeploymentRepository(db)
    job = await dep_repo.get_job_by_id(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.assigned_agent_id != agent.id:
        raise HTTPException(status_code=403, detail="Agent is not authorized to submit logs for this job")

    log = DeploymentLog(
        deployment_id=job.deployment_id,
        log_type=req.log_type,
        log_level=req.log_level,
        message=req.message
    )
    await dep_repo.add_log(log)
    return {"status": "recorded"}

@router.post("/metrics")
async def submit_container_metric(req: ContainerMetricCreate, agent: DeploymentAgent = Depends(get_current_agent), db = Depends(get_db)):
    dep_repo = DeploymentRepository(db)
    metric = ContainerMetric(
        project_id=req.project_id,
        agent_id=agent.id,
        container_id=req.container_id,
        container_status=req.container_status,
        cpu_percent=req.cpu_percent,
        memory_usage_mb=req.memory_usage_mb,
        memory_limit_mb=req.memory_limit_mb,
        uptime_seconds=req.uptime_seconds,
        restart_count=req.restart_count,
    )
    await dep_repo.record_metric(metric)
    return {"status": "recorded"}
