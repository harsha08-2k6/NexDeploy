from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from app.database.connection import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.deployment import Deployment, DeploymentAgent, DeploymentLog
from app.repositories.deployment_repository import DeploymentRepository
from app.schemas.deployment import CiReadyCallback, CiFailedCallback
from app.services.deployment_service import DeploymentService
from app.services.diagnostics_service import classify_failure

router = APIRouter(tags=["Monitoring & Webhooks"])

@router.post("/api/ci/deployment-ready")
async def ci_deployment_ready(data: CiReadyCallback, db = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == data.project_id))
    project = result.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    dep_repo = DeploymentRepository(db)
    service = DeploymentService(dep_repo)
    dep = await service.trigger_deployment(
        project=project,
        commit_hash=data.commit_hash or "ci-head",
        commit_message="Triggered by GitHub Actions CI/CD",
        docker_image=data.docker_image,
        trigger_source="CI_CALLBACK",
        idempotency_key=f"ci:{data.project_id}:{data.commit_hash}",
        vulnerability_status=data.vulnerability_status or "PASSED",
        vulnerability_summary=data.vulnerability_summary,
    )
    if data.build_logs:
        dep.build_log = data.build_logs
        await db.commit()
    return {"status": "accepted", "deployment_id": dep.id}

@router.post("/api/ci/deployment-failed")
async def ci_deployment_failed(data: CiFailedCallback, db = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == data.project_id))
    project = result.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    stage, category, fix = classify_failure(
        data.error_message,
        explicit_category=data.failure_category,
        explicit_stage="BUILD",
    )
    now = datetime.now(timezone.utc)
    dep = Deployment(
        project_id=project.id,
        commit_hash=(data.commit_hash or "ci-head")[:40],
        commit_message="GitHub Actions CI/CD failure",
        trigger_source="CI_CALLBACK",
        status="FAILED",
        failure_stage=stage,
        failure_category=category,
        failure_message=data.error_message,
        suggested_fix=fix,
        build_log=data.build_logs,
        vulnerability_status=data.vulnerability_status or "NOT_SCANNED",
        vulnerability_summary=data.vulnerability_summary,
        started_at=now,
        completed_at=now,
    )
    db.add(dep)
    await db.flush()
    db.add(DeploymentLog(
        deployment_id=dep.id,
        log_type="BUILD",
        log_level="ERROR",
        message=f"[{category}] {data.error_message}"
    ))
    project.status = "FAILED"
    await db.commit()
    return {"status": "recorded", "deployment_id": dep.id}

@router.post("/webhooks/github")
async def github_webhook(payload: dict, db = Depends(get_db)):
    repository = payload.get("repository", {})
    repo_name = repository.get("name")
    owner = repository.get("owner", {}).get("login")
    ref = payload.get("ref", "")

    if repo_name and owner and ref.startswith("refs/heads/"):
        branch = ref.replace("refs/heads/", "")
        result = await db.execute(
            select(Project).where(
                Project.repository_owner == owner,
                Project.repository_name == repo_name,
                Project.branch == branch
            )
        )
        project = result.scalars().first()
        if project:
            head_commit = payload.get("head_commit", {})
            sha = head_commit.get("id", "HEAD")
            msg = head_commit.get("message", "Triggered by GitHub Webhook push")

            service = DeploymentService(DeploymentRepository(db))
            await service.trigger_deployment(
                project,
                commit_hash=sha,
                commit_message=msg,
                trigger_source="GITHUB_PUSH",
                idempotency_key=f"webhook:{project.id}:{sha}",
            )
            return {"status": "deployment_triggered"}

    return {"status": "ignored"}

@router.get("/monitoring/overview")
async def monitoring_overview(current_user: User = Depends(get_current_user), db = Depends(get_db)):
    p_res = await db.execute(select(func.count(Project.id)).where(Project.user_id == current_user.id))
    total_projects = p_res.scalar() or 0

    d_res = await db.execute(
        select(func.count(Deployment.id)).join(Project).where(Project.user_id == current_user.id)
    )
    total_deployments = d_res.scalar() or 0

    s_res = await db.execute(
        select(func.count(Deployment.id)).join(Project).where(Project.user_id == current_user.id, Deployment.status == "SUCCESS")
    )
    successful_deployments = s_res.scalar() or 0

    f_res = await db.execute(
        select(func.count(Deployment.id)).join(Project).where(Project.user_id == current_user.id, Deployment.status == "FAILED")
    )
    failed_deployments = f_res.scalar() or 0

    r_res = await db.execute(select(func.count(Project.id)).where(Project.user_id == current_user.id, Project.status == "RUNNING"))
    running_applications = r_res.scalar() or 0

    completed_builds = successful_deployments + failed_deployments
    build_success_rate = round((successful_deployments / completed_builds) * 100, 1) if completed_builds > 0 else None

    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(seconds=45)
    a_res = await db.execute(
        select(DeploymentAgent).where(DeploymentAgent.status == "ACTIVE").order_by(DeploymentAgent.last_heartbeat.desc())
    )
    agents = list(a_res.scalars().all())
    connected_agents = [
        ag for ag in agents
        if ag.last_heartbeat and (ag.last_heartbeat.replace(tzinfo=timezone.utc) if ag.last_heartbeat.tzinfo is None else ag.last_heartbeat) >= cutoff
    ]
    latest_heartbeat = agents[0].last_heartbeat.isoformat() if agents and agents[0].last_heartbeat else None

    seven_days_ago = now - timedelta(days=6)
    deps_res = await db.execute(
        select(Deployment.created_at)
        .join(Project)
        .where(Project.user_id == current_user.id, Deployment.created_at >= seven_days_ago.replace(hour=0, minute=0, second=0, microsecond=0))
    )
    dep_timestamps = [row[0] for row in deps_res.all() if row[0] is not None]

    day_counts = {}
    ordered_days = []
    for i in range(6, -1, -1):
        day_dt = (now - timedelta(days=i)).date()
        label = day_dt.strftime("%a")
        key = day_dt.isoformat()
        ordered_days.append((key, label))
        day_counts[key] = 0

    for ts in dep_timestamps:
        ts_date = ts.date().isoformat()
        if ts_date in day_counts:
            day_counts[ts_date] += 1

    deployment_activity = [{"day": label, "date": key, "count": day_counts[key]} for key, label in ordered_days]

    return {
        "total_projects": total_projects,
        "total_deployments": total_deployments,
        "successful_deployments": successful_deployments,
        "failed_deployments": failed_deployments,
        "running_applications": running_applications,
        "build_success_rate": build_success_rate,
        "active_agents": len(connected_agents),
        "total_registered_agents": len(agents),
        "agent_status": "Connected" if len(connected_agents) > 0 else "Disconnected",
        "last_agent_heartbeat": latest_heartbeat,
        "deployment_activity": deployment_activity,
    }

@router.get("/monitoring/projects/{project_id}")
async def project_monitoring(project_id: str, current_user: User = Depends(get_current_user), db = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id, Project.user_id == current_user.id))
    project = result.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    dep_repo = DeploymentRepository(db)
    latest_metric = await dep_repo.get_latest_metric(project_id)

    if not latest_metric:
        return {
            "project_id": project.id,
            "project_name": project.project_name,
            "status": project.status,
            "application_port": project.application_port,
            "deployment_url": project.deployment_url,
            "metrics_available": False,
            "message": "No local container metrics reported yet. Start the Windows deployment agent to collect live Docker stats.",
            "metrics": None,
        }

    return {
        "project_id": project.id,
        "project_name": project.project_name,
        "status": project.status,
        "application_port": project.application_port,
        "deployment_url": project.deployment_url,
        "metrics_available": True,
        "metrics": {
            "container_id": latest_metric.container_id,
            "container_status": latest_metric.container_status,
            "cpu_percent": latest_metric.cpu_percent,
            "memory_usage_mb": latest_metric.memory_usage_mb,
            "memory_limit_mb": latest_metric.memory_limit_mb,
            "uptime_seconds": latest_metric.uptime_seconds,
            "restart_count": latest_metric.restart_count,
            "recorded_at": latest_metric.recorded_at.isoformat() if latest_metric.recorded_at else None,
        },
    }
