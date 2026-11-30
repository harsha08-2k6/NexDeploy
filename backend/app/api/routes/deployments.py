from typing import List
from fastapi import APIRouter, Depends, HTTPException
from app.database.connection import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.deployment import Deployment, DeploymentJob, DeploymentLog
from app.repositories.deployment_repository import DeploymentRepository
from app.repositories.project_repository import ProjectRepository
from app.schemas.deployment import DeploymentResponse, DeploymentLogResponse
from app.services.deployment_service import DeploymentService

router = APIRouter(prefix="/deployments", tags=["Deployments"])

@router.get("", response_model=List[DeploymentResponse])
async def list_deployments(current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = DeploymentRepository(db)
    return await repo.get_all_user_deployments(current_user.id)

@router.get("/{deployment_id}", response_model=DeploymentResponse)
async def get_deployment(deployment_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = DeploymentRepository(db)
    dep = await repo.get_by_id(deployment_id)
    if not dep or dep.project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return dep

@router.get("/{deployment_id}/logs", response_model=List[DeploymentLogResponse])
async def get_deployment_logs(deployment_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = DeploymentRepository(db)
    dep = await repo.get_by_id(deployment_id)
    if not dep or dep.project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return await repo.get_logs(deployment_id)

@router.post("/{deployment_id}/restart")
async def restart_deployment(deployment_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = DeploymentRepository(db)
    dep = await repo.get_by_id(deployment_id)
    if not dep or dep.project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Deployment not found")
    
    job = DeploymentJob(
        project_id=dep.project_id,
        deployment_id=dep.id,
        job_type="RESTART",
        status="PENDING"
    )
    await repo.create_job(job)
    await repo.add_log(DeploymentLog(
        deployment_id=dep.id,
        log_type="DEPLOYMENT",
        log_level="INFO",
        message="Restart requested by user."
    ))
    return {"message": "Restart job queued"}

@router.post("/{deployment_id}/rollback")
async def rollback_deployment(deployment_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = DeploymentRepository(db)
    dep = await repo.get_by_id(deployment_id)
    if not dep or dep.project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Deployment not found")
    
    service = DeploymentService(repo)
    new_dep = await service.trigger_deployment(dep.project, commit_hash=dep.commit_hash, commit_message=f"Rollback to {dep.commit_hash[:7]}", docker_image=dep.docker_image)
    return {"message": "Rollback deployment initiated", "deployment_id": new_dep.id}

@router.post("/{deployment_id}/cancel")
async def cancel_deployment(deployment_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    repo = DeploymentRepository(db)
    dep = await repo.get_by_id(deployment_id)
    if not dep or dep.project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Deployment not found")
    
    dep.status = "CANCELLED"
    await repo.update_deployment(dep)
    return {"message": "Deployment cancelled"}

