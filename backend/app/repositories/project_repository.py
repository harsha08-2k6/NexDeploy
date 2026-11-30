from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.project import Project
from app.models.deployment_config import DeploymentConfig

class ProjectRepository:
    def __init__(self, db):
        self.db = db

    async def get_by_id(self, project_id: str, user_id: Optional[str] = None) -> Optional[Project]:
        query = select(Project).options(
            selectinload(Project.config),
            selectinload(Project.deployments)
        ).where(Project.id == project_id)
        if user_id:
            query = query.where(Project.user_id == user_id)
        result = await self.db.execute(query)
        return result.scalars().first()

    async def get_all_by_user(self, user_id: str) -> List[Project]:
        result = await self.db.execute(
            select(Project)
            .options(selectinload(Project.config), selectinload(Project.deployments))
            .where(Project.user_id == user_id)
            .order_by(Project.created_at.desc())
        )
        return list(result.scalars().all())

    async def create(self, project: Project, config: DeploymentConfig) -> Project:
        self.db.add(project)
        await self.db.flush()
        config.project_id = project.id
        self.db.add(config)
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def update(self, project: Project) -> Project:
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def delete(self, project: Project) -> None:
        self.db.delete(project)
        await self.db.commit()
