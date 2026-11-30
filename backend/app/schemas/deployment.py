from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class DeploymentBase(BaseModel):
    project_id: str
    commit_hash: str
    commit_message: Optional[str] = None
    docker_image: Optional[str] = None

class DeploymentCreate(DeploymentBase):
    pass

class DeploymentResponse(DeploymentBase):
    id: str
    status: str
    build_log: Optional[str] = None
    deployment_log: Optional[str] = None
    deployment_url: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class DeploymentLogCreate(BaseModel):
    log_type: str = "DEPLOYMENT"
    log_level: str = "INFO"
    message: str

class DeploymentLogResponse(BaseModel):
    id: str
    deployment_id: str
    log_type: str
    log_level: str
    message: str
    timestamp: datetime

    class Config:
        from_attributes = True

class AgentRegisterRequest(BaseModel):
    agent_name: str
    shared_secret: str

class AgentRegisterResponse(BaseModel):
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

class JobStatusUpdateRequest(BaseModel):
    status: str # HEALTH_CHECK, SUCCESS, FAILED
    deployment_url: Optional[str] = None
    assigned_port: Optional[int] = None
    error_message: Optional[str] = None

class CiReadyCallback(BaseModel):
    project_id: str
    commit_hash: str
    docker_image: str
    build_logs: Optional[str] = None

class CiFailedCallback(BaseModel):
    project_id: str
    commit_hash: str
    error_message: str
    build_logs: Optional[str] = None
