from datetime import datetime, timedelta, timezone
from typing import Optional, List
from sqlalchemy import select, or_
from sqlalchemy.orm import selectinload
from app.models.deployment import Deployment, DeploymentJob, DeploymentAgent, DeploymentLog, ContainerMetric
from app.models.project import Project

LEASE_DURATION_SECONDS = 120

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
        if job.idempotency_key:
            existing = await self.db.execute(
                select(DeploymentJob).where(DeploymentJob.idempotency_key == job.idempotency_key)
            )
            found = existing.scalars().first()
            if found:
                return found
        self.db.add(job)
        await self.db.commit()
        await self.db.refresh(job)
        return job

    async def get_pending_job(self) -> Optional[DeploymentJob]:
        now = datetime.now(timezone.utc)
        result = await self.db.execute(
            select(DeploymentJob)
            .options(selectinload(DeploymentJob.project), selectinload(DeploymentJob.deployment))
            .where(
                or_(
                    DeploymentJob.status.in_(["PENDING", "RETRYING"]),
                    (DeploymentJob.status.in_(["CLAIMED", "RUNNING"])) & (DeploymentJob.lease_expires_at < now)
                )
            )
            .order_by(DeploymentJob.created_at.asc())
        )
        return result.scalars().first()

    async def claim_job_atomically(self, job_id: str, agent_id: str) -> Optional[DeploymentJob]:
        """Claim a job if it is PENDING/RETRYING or its previous lease expired."""
        now = datetime.now(timezone.utc)
        query = (
            select(DeploymentJob)
            .options(selectinload(DeploymentJob.project), selectinload(DeploymentJob.deployment))
            .where(DeploymentJob.id == job_id)
        )
        # Use row-level lock on PostgreSQL to prevent concurrent claims
        if getattr(self.db, "bind", None) and self.db.bind.dialect.name == "postgresql":
            query = query.with_for_update(skip_locked=True)

        result = await self.db.execute(query)
        job = result.scalars().first()
        if not job:
            return None

        lease_expired = job.lease_expires_at and (
            job.lease_expires_at.replace(tzinfo=timezone.utc) if job.lease_expires_at.tzinfo is None else job.lease_expires_at
        ) < now

        if job.status in ["PENDING", "RETRYING"] or (job.status in ["CLAIMED", "RUNNING"] and lease_expired):
            job.status = "CLAIMED"
            job.assigned_agent_id = agent_id
            job.claimed_at = now
            job.lease_expires_at = now + timedelta(seconds=LEASE_DURATION_SECONDS)
            await self.db.commit()
            await self.db.refresh(job)
            return job
        return None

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

    async def record_metric(self, metric: ContainerMetric) -> ContainerMetric:
        self.db.add(metric)
        await self.db.commit()
        await self.db.refresh(metric)
        return metric

    async def get_latest_metric(self, project_id: str) -> Optional[ContainerMetric]:
        result = await self.db.execute(
            select(ContainerMetric)
            .where(ContainerMetric.project_id == project_id)
            .order_by(ContainerMetric.recorded_at.desc())
        )
        return result.scalars().first()
