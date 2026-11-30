from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict

class DeploymentBase(BaseModel):
    project_id: str
    commit_hash: str
    commit_message: Optional[str] = None
    docker_image: Optional[str] = None

class DeploymentCreate(DeploymentBase):
    trigger_source: str = "MANUAL"

class DeploymentResponse(DeploymentBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    status: str
    trigger_source: Optional[str] = "MANUAL"
    build_log: Optional[str] = None
    deployment_log: Optional[str] = None
    deployment_url: Optional[str] = None
    container_id: Optional[str] = None
    allocated_port: Optional[int] = None
    health_check_result: Optional[str] = None
    failure_stage: Optional[str] = None
    failure_category: Optional[str] = None
    failure_message: Optional[str] = None
    suggested_fix: Optional[str] = None
    rollback_source_id: Optional[str] = None
    vulnerability_status: Optional[str] = None
    vulnerability_summary: Optional[str] = None
    build_started_at: Optional[datetime] = None
    build_completed_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime

class DeploymentLogCreate(BaseModel):
    log_type: str = "DEPLOYMENT"
    log_level: str = "INFO"
    message: str

class DeploymentLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deployment_id: str
    log_type: str
    log_level: str
    message: str
    timestamp: datetime

class AgentRegisterRequest(BaseModel):
    agent_name: str
    shared_secret: str

class AgentRegisterResponse(BaseModel):
    agent_id: str
    agent_token: str
    message: str

class AgentInfoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    agent_name: str
    status: str
    last_heartbeat: Optional[datetime] = None
    revoked_at: Optional[datetime] = None
    token_rotated_at: Optional[datetime] = None
    created_at: datetime

class AgentRotateResponse(BaseModel):
    agent_id: str
    agent_token: str
    message: str

class AgentHeartbeatRequest(BaseModel):
    agent_id: str

class JobClaimResponse(BaseModel):
    job_id: str
    job_type: str
    deployment_id: str
    project_id: str
    project_name: str
    docker_image: str
    application_port: int
    health_check_path: str
    env_vars: Dict[str, str]
    retry_count: int = 0
    max_retries: int = 2
    lease_expires_at: Optional[datetime] = None

class JobStatusUpdateRequest(BaseModel):
    status: str # DEPLOYING, HEALTH_CHECK, SUCCESS, FAILED, CANCELLED
    deployment_url: Optional[str] = None
    assigned_port: Optional[int] = None
    container_id: Optional[str] = None
    health_check_result: Optional[str] = None
    failure_stage: Optional[str] = None
    failure_category: Optional[str] = None
    error_message: Optional[str] = None

class ContainerMetricCreate(BaseModel):
    project_id: str
    container_id: Optional[str] = None
    container_status: str = "running"
    cpu_percent: Optional[float] = None
    memory_usage_mb: Optional[float] = None
    memory_limit_mb: Optional[float] = None
    uptime_seconds: Optional[int] = None
    restart_count: int = 0

class ContainerMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    agent_id: Optional[str] = None
    container_id: Optional[str] = None
    container_status: str
    cpu_percent: Optional[float] = None
    memory_usage_mb: Optional[float] = None
    memory_limit_mb: Optional[float] = None
    uptime_seconds: Optional[int] = None
    restart_count: int = 0
    recorded_at: datetime

class CiReadyCallback(BaseModel):
    project_id: str
    commit_hash: str
    docker_image: str
    build_logs: Optional[str] = None
    vulnerability_status: Optional[str] = None
    vulnerability_summary: Optional[str] = None

class CiFailedCallback(BaseModel):
    project_id: str
    commit_hash: str
    error_message: str
    build_logs: Optional[str] = None
    failure_category: Optional[str] = None
    vulnerability_status: Optional[str] = None
    vulnerability_summary: Optional[str] = None
