from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field

class ProjectBase(BaseModel):
    project_name: str
    repository_owner: str
    repository_name: str
    repository_url: str
    branch: str = "main"
    framework: str
    build_command: Optional[str] = None
    start_command: Optional[str] = None
    application_port: Optional[int] = 3000

class ProjectCreate(ProjectBase):
    environment_variables: Optional[Dict[str, str]] = Field(default_factory=dict)
    health_check_path: Optional[str] = "/"

class ProjectUpdate(BaseModel):
    project_name: Optional[str] = None
    branch: Optional[str] = None
    framework: Optional[str] = None
    build_command: Optional[str] = None
    start_command: Optional[str] = None
    application_port: Optional[int] = None
    health_check_path: Optional[str] = None
    environment_variables: Optional[Dict[str, str]] = None

class ProjectResponse(ProjectBase):
    id: str
    user_id: str
    deployment_url: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    latest_deployment: Optional[Any] = None

    class Config:
        from_attributes = True

class RepositoryAnalysisRequest(BaseModel):
    owner: str
    repo: str
    branch: Optional[str] = "main"

class RepositoryAnalysisResponse(BaseModel):
    detected_framework: str
    confidence: float
    build_command: str
    start_command: str
    suggested_port: int
    health_check_path: str
    has_dockerfile: bool
    dockerfile_content: Optional[str] = None
    workflow_content: Optional[str] = None
