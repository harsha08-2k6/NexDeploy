import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer
from sqlalchemy.orm import relationship
from app.database.connection import Base

def generate_uuid():
    return str(uuid.uuid4())

class Project(Base):
    __tablename__ = "projects"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    project_name = Column(String(150), nullable=False)
    repository_owner = Column(String(100), nullable=False)
    repository_name = Column(String(100), nullable=False)
    repository_url = Column(String(500), nullable=False)
    branch = Column(String(100), default="main", nullable=False)
    framework = Column(String(50), nullable=False)
    build_command = Column(String(500), nullable=True)
    start_command = Column(String(500), nullable=True)
    application_port = Column(Integer, nullable=True)
    deployment_url = Column(String(500), nullable=True)
    status = Column(String(50), default="READY", nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="projects")
    deployments = relationship("Deployment", back_populates="project", cascade="all, delete-orphan", order_by="Deployment.created_at.desc()")
    config = relationship("DeploymentConfig", back_populates="project", uselist=False, cascade="all, delete-orphan")
    jobs = relationship("DeploymentJob", back_populates="project", cascade="all, delete-orphan")
