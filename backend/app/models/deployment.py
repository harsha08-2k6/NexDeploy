import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database.connection import Base

def generate_uuid():
    return str(uuid.uuid4())

class Deployment(Base):
    __tablename__ = "deployments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    commit_hash = Column(String(40), nullable=False)
    commit_message = Column(String(500), nullable=True)
    docker_image = Column(String(500), nullable=True)
    status = Column(String(50), default="QUEUED", nullable=False) # QUEUED, CLONING, DETECTING, BUILDING, PUBLISHING, DEPLOYING, HEALTH_CHECK, SUCCESS, FAILED, CANCELLED
    build_log = Column(Text, nullable=True)
    deployment_log = Column(Text, nullable=True)
    deployment_url = Column(String(500), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    project = relationship("Project", back_populates="deployments")
    logs = relationship("DeploymentLog", back_populates="deployment", cascade="all, delete-orphan", order_by="DeploymentLog.timestamp")
    jobs = relationship("DeploymentJob", back_populates="deployment", cascade="all, delete-orphan")

class DeploymentJob(Base):
    __tablename__ = "deployment_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    deployment_id = Column(String(36), ForeignKey("deployments.id", ondelete="CASCADE"), nullable=False)
    job_type = Column(String(50), default="DEPLOY", nullable=False) # DEPLOY, RESTART, STOP, ROLLBACK
    status = Column(String(50), default="PENDING", nullable=False) # PENDING, CLAIMED, RUNNING, COMPLETED, FAILED
    assigned_agent_id = Column(String(36), ForeignKey("deployment_agents.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    claimed_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    project = relationship("Project", back_populates="jobs")
    deployment = relationship("Deployment", back_populates="jobs")
    agent = relationship("DeploymentAgent", back_populates="jobs")

class DeploymentAgent(Base):
    __tablename__ = "deployment_agents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    agent_name = Column(String(100), nullable=False)
    agent_token_hash = Column(String(128), unique=True, nullable=False)
    status = Column(String(50), default="ACTIVE", nullable=False)
    last_heartbeat = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    jobs = relationship("DeploymentJob", back_populates="agent")

class DeploymentLog(Base):
    __tablename__ = "deployment_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deployment_id = Column(String(36), ForeignKey("deployments.id", ondelete="CASCADE"), nullable=False, index=True)
    log_type = Column(String(50), default="DEPLOYMENT", nullable=False) # BUILD, DEPLOYMENT, APPLICATION
    log_level = Column(String(20), default="INFO", nullable=False)
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    deployment = relationship("Deployment", back_populates="logs")
