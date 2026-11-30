import os
import sys
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database.connection import Base, get_db, SyncToAsyncSession
from app.core.config import settings
from app.core.security import create_access_token
from app.models.user import User
from app.models.deployment import DeploymentJob
from app.services.project_service import ProjectService

# Isolated in-memory SQLite database for automated tests (never touches real PostgreSQL)
TEST_ENGINE = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=TEST_ENGINE)

async def override_get_db():
    session = TestingSessionLocal()
    db = SyncToAsyncSession(session)
    try:
        yield db
    finally:
        await db.close()

@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=TEST_ENGINE)
    app.dependency_overrides[get_db] = override_get_db
    yield
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=TEST_ENGINE)

client = TestClient(app)

def _create_user(github_id: str, username: str):
    session = TestingSessionLocal()
    u = User(github_id=github_id, username=username, email=f"{username}@example.com")
    session.add(u)
    session.commit()
    session.refresh(u)
    token = create_access_token(u.id)
    user_id = u.id
    session.close()
    return user_id, {"Authorization": f"Bearer {token}"}

def _create_project_for_user(headers, name="demo-app"):
    res = client.post(
        "/projects",
        headers=headers,
        json={
            "project_name": name,
            "repository_owner": "acme",
            "repository_name": name,
            "repository_url": f"https://github.com/acme/{name}",
            "branch": "main",
            "framework": "React + Vite",
            "build_command": "npm run build",
            "start_command": "nginx -g 'daemon off;'",
            "application_port": 80,
        },
    )
    assert res.status_code == 200
    return res.json()


# 1. Authentication & Authorization
def test_auth_required_for_protected_endpoints():
    assert client.get("/projects").status_code == 401
    assert client.get("/deployments").status_code == 401
    assert client.get("/projects", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401


# 2. Project Ownership Isolation
def test_project_and_deployment_ownership():
    _, headers_a = _create_user("101", "alice")
    _, headers_b = _create_user("102", "bob")

    proj = _create_project_for_user(headers_a, "alice-app")
    pid = proj["id"]

    # Bob cannot read, update, deploy, or delete Alice's project
    assert client.get(f"/projects/{pid}", headers=headers_b).status_code == 404
    assert client.patch(f"/projects/{pid}", headers=headers_b, json={"project_name": "hijack"}).status_code == 404
    assert client.delete(f"/projects/{pid}", headers=headers_b).status_code == 404
    assert client.post(f"/projects/{pid}/deploy", headers=headers_b).status_code == 404

    dep = client.post(f"/projects/{pid}/deploy", headers=headers_a).json()
    assert client.get(f"/deployments/{dep['deployment_id']}", headers=headers_b).status_code == 404


# 3. Framework Detection & Dockerfile/Workflow Generation
@pytest.mark.anyio
async def test_framework_detection_and_workflow_generation():
    with patch("app.services.github_service.GitHubService.get_repo_contents", new=AsyncMock(return_value=[{"name": "vite.config.js"}, {"name": "package.json"}])):
        res = await ProjectService.analyze_repository("tok", "acme", "web", "main")
        assert res["detected_framework"] == "React + Vite"
        assert res["suggested_port"] == 80
        assert "FROM nginx:alpine" in res["dockerfile_content"]

    with patch("app.services.github_service.GitHubService.get_repo_contents", new=AsyncMock(return_value=[{"name": "requirements.txt"}, {"name": "main.py"}])), \
         patch("app.services.github_service.GitHubService.get_file_content", new=AsyncMock(return_value="fastapi\nuvicorn\n")):
        res_fa = await ProjectService.analyze_repository("tok", "acme", "api", "main")
        assert res_fa["detected_framework"] == "FastAPI"
        assert res_fa["suggested_port"] == 8000

    wf = ProjectService.generate_github_workflow("acme", "web", "main", "proj-1", "http://localhost:8000")
    assert "ghcr.io" in wf
    assert "trivy-action" in wf


# 4. Agent Token Validation, Rotation & Revocation
def test_agent_security_registration_rotation_and_revocation():
    _, user_headers = _create_user("201", "admin")

    # Wrong shared secret -> 403
    bad_reg = client.post("/agent/register", json={"agent_name": "win-1", "shared_secret": "wrong"})
    assert bad_reg.status_code == 403

    # Valid registration
    reg = client.post("/agent/register", json={"agent_name": "win-1", "shared_secret": settings.AGENT_SHARED_SECRET})
    assert reg.status_code == 200
    data = reg.json()
    agent_id = data["agent_id"]
    token_1 = data["agent_token"]

    # Heartbeat succeeds with token_1
    assert client.post("/agent/heartbeat", headers={"X-Agent-Token": token_1}).status_code == 200

    # Rotate token -> token_1 is invalidated, token_2 works
    rot = client.post(f"/agent/agents/{agent_id}/rotate-token", headers=user_headers)
    assert rot.status_code == 200
    token_2 = rot.json()["agent_token"]
    assert token_2 != token_1
    assert client.post("/agent/heartbeat", headers={"X-Agent-Token": token_1}).status_code == 401
    assert client.post("/agent/heartbeat", headers={"X-Agent-Token": token_2}).status_code == 200

    # Revoke agent -> token_2 is rejected
    rev = client.post(f"/agent/agents/{agent_id}/revoke", headers=user_headers)
    assert rev.status_code == 200
    assert client.post("/agent/heartbeat", headers={"X-Agent-Token": token_2}).status_code == 401


# 5. Reliable Job Queue, Locking, Lease Expiration & Transient Retries
def test_job_claiming_ownership_lease_and_retry():
    _, user_headers = _create_user("301", "owner")
    proj = _create_project_for_user(user_headers, "queue-app")
    dep_res = client.post(f"/projects/{proj['id']}/deploy", headers=user_headers).json()
    dep_id = dep_res["deployment_id"]

    a1 = client.post("/agent/register", json={"agent_name": "agent-1", "shared_secret": settings.AGENT_SHARED_SECRET}).json()
    a2 = client.post("/agent/register", json={"agent_name": "agent-2", "shared_secret": settings.AGENT_SHARED_SECRET}).json()
    h1 = {"X-Agent-Token": a1["agent_token"]}
    h2 = {"X-Agent-Token": a2["agent_token"]}

    poll = client.get("/agent/jobs", headers=h1).json()
    assert poll["has_job"] is True
    job_id = poll["job_id"]

    # Agent 1 claims job; Agent 2 cannot claim or update it
    assert client.post(f"/agent/jobs/{job_id}/claim", headers=h1).status_code == 200
    assert client.post(f"/agent/jobs/{job_id}/claim", headers=h2).status_code == 400
    assert client.post(f"/agent/jobs/{job_id}/status", headers=h2, json={"status": "SUCCESS"}).status_code == 403

    # Transient failure triggers RETRYING
    fail_res = client.post(
        f"/agent/jobs/{job_id}/status",
        headers=h1,
        json={"status": "FAILED", "failure_category": "HEALTH_CHECK_TIMEOUT", "error_message": "Probe timed out"},
    )
    assert fail_res.status_code == 200
    assert fail_res.json()["job_status"] == "RETRYING"

    dep_detail = client.get(f"/deployments/{dep_id}", headers=user_headers).json()
    assert dep_detail["failure_category"] == "HEALTH_CHECK_TIMEOUT"
    assert dep_detail["suggested_fix"] is not None

    # Expire lease manually and verify Agent 2 can reclaim
    assert client.post(f"/agent/jobs/{job_id}/claim", headers=h2).status_code == 200
    session = TestingSessionLocal()
    job_row = session.query(DeploymentJob).filter(DeploymentJob.id == job_id).first()
    job_row.lease_expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
    session.commit()
    session.close()

    reclaim = client.post(f"/agent/jobs/{job_id}/claim", headers=h1)
    assert reclaim.status_code == 200


# 6. Rollback Validation & Container Metrics
def test_rollback_validation_and_metrics():
    _, user_headers = _create_user("401", "deployer")
    proj = _create_project_for_user(user_headers, "rb-app")
    dep1 = client.post(f"/projects/{proj['id']}/deploy", headers=user_headers).json()["deployment_id"]

    # Cannot rollback a QUEUED deployment
    bad_rb = client.post(f"/deployments/{dep1}/rollback", headers=user_headers)
    assert bad_rb.status_code == 400

    # Complete dep1 as SUCCESS via agent
    ag = client.post("/agent/register", json={"agent_name": "agent-rb", "shared_secret": settings.AGENT_SHARED_SECRET}).json()
    ah = {"X-Agent-Token": ag["agent_token"]}
    job_id = client.get("/agent/jobs", headers=ah).json()["job_id"]
    client.post(f"/agent/jobs/{job_id}/claim", headers=ah)
    client.post(
        f"/agent/jobs/{job_id}/status",
        headers=ah,
        json={
            "status": "SUCCESS",
            "deployment_url": "http://localhost:3105",
            "assigned_port": 3105,
            "container_id": "abc123def456",
            "health_check_result": "PASSED",
        },
    )

    # Rollback to SUCCESS deployment succeeds and creates a ROLLBACK deployment
    ok_rb = client.post(f"/deployments/{dep1}/rollback", headers=user_headers)
    assert ok_rb.status_code == 200
    rb_id = ok_rb.json()["deployment_id"]
    assert rb_id != dep1

    rb_detail = client.get(f"/deployments/{rb_id}", headers=user_headers).json()
    assert rb_detail["trigger_source"] == "ROLLBACK"
    assert rb_detail["rollback_source_id"] == dep1

    # Metrics: unavailable initially, then populated when agent reports
    m_empty = client.get(f"/monitoring/projects/{proj['id']}", headers=user_headers).json()
    assert m_empty["metrics_available"] is False

    client.post(
        "/agent/metrics",
        headers=ah,
        json={
            "project_id": proj["id"],
            "container_id": "abc123def456",
            "container_status": "running",
            "cpu_percent": 1.45,
            "memory_usage_mb": 64.5,
            "memory_limit_mb": 512.0,
            "uptime_seconds": 120,
            "restart_count": 0,
        },
    )
    m_live = client.get(f"/monitoring/projects/{proj['id']}", headers=user_headers).json()
    assert m_live["metrics_available"] is True
    assert m_live["metrics"]["cpu_percent"] == 1.45
    assert m_live["metrics"]["memory_usage_mb"] == 64.5
