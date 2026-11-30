from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.deployment import Deployment, DeploymentJob, DeploymentAgent, DeploymentLog
from app.models.project import Project

class DeploymentRepository:
    def __init__(self, db):
        self.db = db

    async def get_by_id(self, deployment_id: str) -> Optional[Deployment]:
        result = await self.db.execute(
            select(Deployment)
            .options(selectinload(Deployment.project), selectinload(Deployment.logs))
            .where(Deployment.id == deployment_id)
        )
        return result.scalars().first()

    async def get_by_project(self, project_id: str) -> List[Deployment]:
        result = await self.db.execute(
            select(Deployment).where(Deployment.project_id == project_id)
            .order_by(Deployment.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_all_user_deployments(self, user_id: str) -> List[Deployment]:
        result = await self.db.execute(
            select(Deployment)
            .join(Deployment.project)
            .where(Project.user_id == user_id)
            .order_by(Deployment.created_at.desc())
        )
        return list(result.scalars().all())

    async def create_deployment(self, deployment: Deployment) -> Deployment:
        self.db.add(deployment)
        await self.db.commit()
        await self.db.refresh(deployment)
        return deployment

    async def update_deployment(self, deployment: Deployment) -> Deployment:
        await self.db.commit()
        await self.db.refresh(deployment)
        return deployment

    async def create_job(self, job: DeploymentJob) -> DeploymentJob:
        self.db.add(job)
        await self.db.commit()
        await self.db.refresh(job)
        return job

    async def get_pending_job(self) -> Optional[DeploymentJob]:
        result = await self.db.execute(
            select(DeploymentJob)
            .options(selectinload(DeploymentJob.project), selectinload(DeploymentJob.deployment))
            .where(DeploymentJob.status == "PENDING")
            .order_by(DeploymentJob.created_at.asc())
        )
        return result.scalars().first()

    async def get_job_by_id(self, job_id: str) -> Optional[DeploymentJob]:
        result = await self.db.execute(
            select(DeploymentJob)
            .options(selectinload(DeploymentJob.project), selectinload(DeploymentJob.deployment))
            .where(DeploymentJob.id == job_id)
        )
        return result.scalars().first()

    async def add_log(self, log: DeploymentLog) -> DeploymentLog:
        self.db.add(log)
        await self.db.commit()
        return log

    async def get_logs(self, deployment_id: str) -> List[DeploymentLog]:
        result = await self.db.execute(
            select(DeploymentLog)
            .where(DeploymentLog.deployment_id == deployment_id)
            .order_by(DeploymentLog.timestamp.asc())
        )
        return list(result.scalars().all())
