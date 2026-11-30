from datetime import datetime, timezone
from typing import Optional, Dict, Any
from app.repositories.deployment_repository import DeploymentRepository
from app.models.deployment import Deployment, DeploymentJob, DeploymentLog
from app.models.project import Project

class DeploymentService:
    def __init__(self, repo: DeploymentRepository):
        self.repo = repo

    async def trigger_deployment(self, project: Project, commit_hash: str = "manual", commit_message: str = "Manual trigger", docker_image: Optional[str] = None) -> Deployment:
        deployment = Deployment(
            project_id=project.id,
            commit_hash=commit_hash[:40],
            commit_message=commit_message,
            docker_image=docker_image or f"ghcr.io/{project.repository_owner.lower()}/{project.repository_name.lower()}:latest",
            status="QUEUED",
            started_at=datetime.now(timezone.utc)
        )
        deployment = await self.repo.create_deployment(deployment)

        # Log initial event
        await self.repo.add_log(DeploymentLog(
            deployment_id=deployment.id,
            log_type="DEPLOYMENT",
            log_level="INFO",
            message=f"Deployment queued for commit {commit_hash}."
        ))

        # Create Deployment Job for Agent
        job = DeploymentJob(
            project_id=project.id,
            deployment_id=deployment.id,
            job_type="DEPLOY",
            status="PENDING"
        )
        await self.repo.create_job(job)

        project.status = "DEPLOYING"
        await self.repo.db.commit()
        return deployment

    async def add_log(self, deployment_id: str, message: str, log_type: str = "DEPLOYMENT", log_level: str = "INFO"):
        log = DeploymentLog(
            deployment_id=deployment_id,
            log_type=log_type,
            log_level=log_level,
            message=message
        )
        await self.repo.add_log(log)
