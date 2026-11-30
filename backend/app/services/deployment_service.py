from datetime import datetime, timezone
from typing import Optional
from app.repositories.deployment_repository import DeploymentRepository
from app.models.deployment import Deployment, DeploymentJob, DeploymentLog
from app.models.project import Project

class DeploymentService:
    def __init__(self, repo: DeploymentRepository):
        self.repo = repo

    async def trigger_deployment(
        self,
        project: Project,
        commit_hash: str = "manual",
        commit_message: str = "Manual trigger",
        docker_image: Optional[str] = None,
        trigger_source: str = "MANUAL",
        rollback_source_id: Optional[str] = None,
        job_type: str = "DEPLOY",
        idempotency_key: Optional[str] = None,
        vulnerability_status: Optional[str] = None,
        vulnerability_summary: Optional[str] = None,
    ) -> Deployment:
        resolved_image = docker_image or f"ghcr.io/{project.repository_owner.lower()}/{project.repository_name.lower()}:{commit_hash[:40]}"
        deployment = Deployment(
            project_id=project.id,
            commit_hash=commit_hash[:40],
            commit_message=commit_message,
            docker_image=resolved_image,
            trigger_source=trigger_source,
            rollback_source_id=rollback_source_id,
            vulnerability_status=vulnerability_status or "NOT_SCANNED",
            vulnerability_summary=vulnerability_summary,
            status="QUEUED",
            started_at=datetime.now(timezone.utc)
        )
        deployment = await self.repo.create_deployment(deployment)

        await self.repo.add_log(DeploymentLog(
            deployment_id=deployment.id,
            log_type="DEPLOYMENT",
            log_level="INFO",
            message=f"Deployment queued ({trigger_source}) for commit {commit_hash[:12]} using image {resolved_image}."
        ))

        job = DeploymentJob(
            project_id=project.id,
            deployment_id=deployment.id,
            job_type=job_type,
            status="PENDING",
            idempotency_key=idempotency_key or f"{job_type}:{deployment.id}"
        )
        await self.repo.create_job(job)

        project.status = "DEPLOYING"
        await self.repo.db.commit()
        return deployment

    async def rollback_to_deployment(self, source_deployment: Deployment) -> Deployment:
        if source_deployment.status != "SUCCESS":
            raise ValueError("Rollback is only allowed to a previously successful deployment.")
        if not source_deployment.docker_image:
            raise ValueError("Selected deployment does not have a valid Docker image reference.")

        return await self.trigger_deployment(
            project=source_deployment.project,
            commit_hash=source_deployment.commit_hash,
            commit_message=f"Rollback to #{source_deployment.id[:8]} ({source_deployment.commit_hash[:7]})",
            docker_image=source_deployment.docker_image,
            trigger_source="ROLLBACK",
            rollback_source_id=source_deployment.id,
            job_type="ROLLBACK",
        )

    async def add_log(self, deployment_id: str, message: str, log_type: str = "DEPLOYMENT", log_level: str = "INFO"):
        log = DeploymentLog(
            deployment_id=deployment_id,
            log_type=log_type,
            log_level=log_level,
            message=message
        )
        await self.repo.add_log(log)
