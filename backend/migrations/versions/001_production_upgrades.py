"""Add rollback, diagnostics, reliable job queue, agent rotation, and container metrics.

Revision ID: 001_production_upgrades
Revises:
Create Date: 2026-11-30
"""
from alembic import op
import sqlalchemy as sa

revision = "001_production_upgrades"
down_revision = None
branch_labels = None
depends_on = None

def upgrade() -> None:
    # Deployments columns
    for col_name, col_type in [
        ("trigger_source", sa.String(50)),
        ("container_id", sa.String(100)),
        ("allocated_port", sa.Integer()),
        ("health_check_result", sa.String(50)),
        ("failure_stage", sa.String(50)),
        ("failure_category", sa.String(80)),
        ("failure_message", sa.Text()),
        ("suggested_fix", sa.Text()),
        ("rollback_source_id", sa.String(36)),
        ("vulnerability_status", sa.String(40)),
        ("vulnerability_summary", sa.Text()),
        ("build_started_at", sa.DateTime(timezone=True)),
        ("build_completed_at", sa.DateTime(timezone=True)),
    ]:
        op.execute(sa.text(f"ALTER TABLE deployments ADD COLUMN IF NOT EXISTS {col_name} VARCHAR(50)") if isinstance(col_type, sa.String) and col_type.length == 50 else sa.text("SELECT 1"))

    # Use raw PostgreSQL IF NOT EXISTS for idempotency on existing databases
    stmts = [
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS trigger_source VARCHAR(50) NOT NULL DEFAULT 'MANUAL'",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS container_id VARCHAR(100)",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS allocated_port INTEGER",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS health_check_result VARCHAR(50)",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS failure_stage VARCHAR(50)",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS failure_category VARCHAR(80)",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS failure_message TEXT",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS suggested_fix TEXT",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS rollback_source_id VARCHAR(36)",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS vulnerability_status VARCHAR(40)",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS vulnerability_summary TEXT",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS build_started_at TIMESTAMPTZ",
        "ALTER TABLE deployments ADD COLUMN IF NOT EXISTS build_completed_at TIMESTAMPTZ",
        "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS max_retries INTEGER NOT NULL DEFAULT 2",
        "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS lease_expires_at TIMESTAMPTZ",
        "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128)",
        "ALTER TABLE deployment_jobs ADD COLUMN IF NOT EXISTS last_error TEXT",
        "ALTER TABLE deployment_agents ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ",
        "ALTER TABLE deployment_agents ADD COLUMN IF NOT EXISTS token_rotated_at TIMESTAMPTZ",
        """
        CREATE TABLE IF NOT EXISTS container_metrics (
            id VARCHAR(36) PRIMARY KEY,
            project_id VARCHAR(36) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            agent_id VARCHAR(36) REFERENCES deployment_agents(id) ON DELETE SET NULL,
            container_id VARCHAR(100),
            container_status VARCHAR(50) NOT NULL DEFAULT 'unknown',
            cpu_percent DOUBLE PRECISION,
            memory_usage_mb DOUBLE PRECISION,
            memory_limit_mb DOUBLE PRECISION,
            uptime_seconds INTEGER,
            restart_count INTEGER NOT NULL DEFAULT 0,
            recorded_at TIMESTAMPTZ DEFAULT NOW()
        )
        """,
    ]
    for s in stmts:
        op.execute(sa.text(s))

def downgrade() -> None:
    op.execute(sa.text("DROP TABLE IF EXISTS container_metrics"))
