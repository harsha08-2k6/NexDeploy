import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Integer, Float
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
    trigger_source = Column(String(50), default="MANUAL", nullable=False) # MANUAL, GITHUB_PUSH, CI_CALLBACK, ROLLBACK
    status = Column(String(50), default="QUEUED", nullable=False, index=True) # QUEUED, CLONING, DETECTING, BUILDING, PUBLISHING, DEPLOYING, HEALTH_CHECK, RETRYING, SUCCESS, FAILED, CANCELLED
    build_log = Column(Text, nullable=True)
    deployment_log = Column(Text, nullable=True)
    deployment_url = Column(String(500), nullable=True)
    container_id = Column(String(100), nullable=True)
    allocated_port = Column(Integer, nullable=True)
    health_check_result = Column(String(50), nullable=True) # PASSED, FAILED, TIMEOUT, PENDING
    failure_stage = Column(String(50), nullable=True)
    failure_category = Column(String(80), nullable=True)
    failure_message = Column(Text, nullable=True)
    suggested_fix = Column(Text, nullable=True)
    rollback_source_id = Column(String(36), ForeignKey("deployments.id", ondelete="SET NULL"), nullable=True)
    vulnerability_status = Column(String(40), nullable=True) # PASSED, BLOCKED, WARNINGS, NOT_SCANNED
    vulnerability_summary = Column(Text, nullable=True)
    build_started_at = Column(DateTime(timezone=True), nullable=True)
    build_completed_at = Column(DateTime(timezone=True), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    project = relationship("Project", back_populates="deployments")
    logs = relationship("DeploymentLog", back_populates="deployment", cascade="all, delete-orphan", order_by="DeploymentLog.timestamp")
    jobs = relationship("DeploymentJob", back_populates="deployment", cascade="all, delete-orphan")
    rollback_source = relationship("Deployment", remote_side=[id], uselist=False)

class DeploymentJob(Base):
    __tablename__ = "deployment_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    deployment_id = Column(String(36), ForeignKey("deployments.id", ondelete="CASCADE"), nullable=False)
    job_type = Column(String(50), default="DEPLOY", nullable=False) # DEPLOY, RESTART, STOP, ROLLBACK
    status = Column(String(50), default="PENDING", nullable=False, index=True) # PENDING, CLAIMED, RUNNING, RETRYING, COMPLETED, FAILED, CANCELLED
    assigned_agent_id = Column(String(36), ForeignKey("deployment_agents.id", ondelete="SET NULL"), nullable=True)
    retry_count = Column(Integer, default=0, nullable=False)
    max_retries = Column(Integer, default=2, nullable=False)
    lease_expires_at = Column(DateTime(timezone=True), nullable=True)
    idempotency_key = Column(String(128), unique=True, nullable=True, index=True)
    last_error = Column(Text, nullable=True)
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
    status = Column(String(50), default="ACTIVE", nullable=False) # ACTIVE, REVOKED
    last_heartbeat = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    revoked_at = Column(DateTime(timezone=True), nullable=True)
    token_rotated_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    jobs = relationship("DeploymentJob", back_populates="agent")
    metrics = relationship("ContainerMetric", back_populates="agent")

class DeploymentLog(Base):
    __tablename__ = "deployment_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deployment_id = Column(String(36), ForeignKey("deployments.id", ondelete="CASCADE"), nullable=False, index=True)
    log_type = Column(String(50), default="DEPLOYMENT", nullable=False) # BUILD, DEPLOYMENT, APPLICATION
    log_level = Column(String(20), default="INFO", nullable=False)
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    deployment = relationship("Deployment", back_populates="logs")

class ContainerMetric(Base):
    __tablename__ = "container_metrics"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    agent_id = Column(String(36), ForeignKey("deployment_agents.id", ondelete="SET NULL"), nullable=True)
    container_id = Column(String(100), nullable=True)
    container_status = Column(String(50), default="unknown", nullable=False)
    cpu_percent = Column(Float, nullable=True)
    memory_usage_mb = Column(Float, nullable=True)
    memory_limit_mb = Column(Float, nullable=True)
    uptime_seconds = Column(Integer, nullable=True)
    restart_count = Column(Integer, default=0, nullable=False)
    recorded_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)

    agent = relationship("DeploymentAgent", back_populates="metrics")
