from typing import List, Dict, Any
import json
from fastapi import APIRouter, Depends, HTTPException, status
from app.database.connection import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.deployment import DeploymentJob, DeploymentLog
from app.models.deployment_config import DeploymentConfig
from app.repositories.project_repository import ProjectRepository
from app.repositories.deployment_repository import DeploymentRepository
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, RepositoryAnalysisResponse
from app.services.project_service import ProjectService
from app.services.deployment_service import DeploymentService
from app.core.security import decrypt_value, encrypt_value
from app.core.config import settings

router = APIRouter(prefix="/projects", tags=["Projects"])

@router.post("", response_model=ProjectResponse)
async def create_project(data: ProjectCreate, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = ProjectRepository(db)
    
    env_str = json.dumps(data.environment_variables or {})
    enc_env = encrypt_value(env_str)
    
    project = Project(
        user_id=current_user.id,
        project_name=data.project_name,
        repository_owner=data.repository_owner,
        repository_name=data.repository_name,
        repository_url=data.repository_url,
        branch=data.branch,
        framework=data.framework,
        build_command=data.build_command,
        start_command=data.start_command,
        application_port=data.application_port or 3000,
        status="READY"
    )
    
    config = DeploymentConfig(
        build_command=data.build_command,
        start_command=data.start_command,
        health_check_path=data.health_check_path or "/",
        application_port=data.application_port or 3000,
        environment_variables=enc_env
    )
    
    created = await repo.create(project, config)
    return created

@router.get("", response_model=List[ProjectResponse])
async def list_projects(current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = ProjectRepository(db)
    projects = await repo.get_all_by_user(current_user.id)
    for p in projects:
        if p.deployments and len(p.deployments) > 0:
            p.latest_deployment = p.deployments[0]
    return projects

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = ProjectRepository(db)
    project = await repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.deployments and len(project.deployments) > 0:
        project.latest_deployment = project.deployments[0]
    return project

@router.get("/{project_id}/env")
async def get_project_env(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = ProjectRepository(db)
    project = await repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    env_vars = {}
    health_check_path = "/"
    if project.config:
        health_check_path = project.config.health_check_path or "/"
        if project.config.environment_variables:
            try:
                decrypted = decrypt_value(project.config.environment_variables)
                env_vars = json.loads(decrypted) if decrypted else {}
            except Exception:
                env_vars = {}
    return {
        "environment_variables": env_vars,
        "health_check_path": health_check_path
    }

@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(project_id: str, data: ProjectUpdate, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = ProjectRepository(db)
    project = await repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    for field, val in data.model_dump(exclude_unset=True).items():
        if field == "environment_variables" and val is not None:
            if project.config:
                project.config.environment_variables = encrypt_value(json.dumps(val))
        elif field == "health_check_path" and val is not None:
            if project.config:
                project.config.health_check_path = val
        elif hasattr(project, field):
            setattr(project, field, val)
            if project.config and hasattr(project.config, field):
                setattr(project.config, field, val)

    await repo.update(project)
    return project

@router.delete("/{project_id}")
async def delete_project(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = ProjectRepository(db)
    project = await repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    await repo.delete(project)
    return {"message": "Project deleted successfully"}

@router.post("/{project_id}/analyze", response_model=RepositoryAnalysisResponse)
async def analyze_project(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = ProjectRepository(db)
    project = await repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    token = decrypt_value(current_user.access_token_enc) if current_user.access_token_enc else ""
    analysis = await ProjectService.analyze_repository(token, project.repository_owner, project.repository_name, project.branch)
    workflow = ProjectService.generate_github_workflow(project.repository_owner, project.repository_name, project.branch, project.id, settings.BACKEND_URL)
    analysis["workflow_content"] = workflow
    return analysis

@router.post("/{project_id}/deploy")
async def deploy_project(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    project_repo = ProjectRepository(db)
    project = await project_repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    dep_repo = DeploymentRepository(db)
    service = DeploymentService(dep_repo)
    deployment = await service.trigger_deployment(project, commit_hash="HEAD", commit_message="Deploy triggered from NexDeploy dashboard")
    return {"message": "Deployment queued", "deployment_id": deployment.id}

@router.post("/{project_id}/restart")
async def restart_project(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    project_repo = ProjectRepository(db)
    project = await project_repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if not project.deployments:
        raise HTTPException(status_code=400, detail="No deployments found to restart")

    latest = project.deployments[0]
    dep_repo = DeploymentRepository(db)
    job = DeploymentJob(
        project_id=project.id,
        deployment_id=latest.id,
        job_type="RESTART",
        status="PENDING"
    )
    await dep_repo.create_job(job)
    await dep_repo.add_log(DeploymentLog(
        deployment_id=latest.id,
        log_type="DEPLOYMENT",
        log_level="INFO",
        message="Project restart requested by user."
    ))
    project.status = "DEPLOYING"
    await db.commit()
    return {"message": "Restart job queued", "deployment_id": latest.id}

@router.post("/{project_id}/stop")
async def stop_project(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    project_repo = ProjectRepository(db)
    project = await project_repo.get_by_id(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if project.deployments:
        latest = project.deployments[0]
        dep_repo = DeploymentRepository(db)
        job = DeploymentJob(
            project_id=project.id,
            deployment_id=latest.id,
            job_type="STOP",
            status="PENDING"
        )
        await dep_repo.create_job(job)
        await dep_repo.add_log(DeploymentLog(
            deployment_id=latest.id,
            log_type="DEPLOYMENT",
            log_level="WARNING",
            message="Project stop requested by user."
        ))

    project.status = "STOPPED"
    await db.commit()
    return {"message": "Project stop requested"}
