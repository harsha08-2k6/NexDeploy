import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Integer
from sqlalchemy.orm import relationship
from app.database.connection import Base

def generate_uuid():
    return str(uuid.uuid4())

class DeploymentConfig(Base):
    __tablename__ = "deployment_configs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    project_id = Column(String(36), ForeignKey("projects.id", ondelete="CASCADE"), unique=True, nullable=False)
    build_command = Column(String(500), nullable=True)
    start_command = Column(String(500), nullable=True)
    health_check_path = Column(String(200), default="/", nullable=False)
    application_port = Column(Integer, default=3000, nullable=False)
    environment_variables = Column(Text, nullable=True) # encrypted json string
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    project = relationship("Project", back_populates="config")
