from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from app.database.connection import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.deployment import Deployment, DeploymentAgent

router = APIRouter(tags=["Monitoring & Webhooks"])

@router.post("/api/ci/deployment-ready")
async def ci_deployment_ready(data: dict, db = Depends(get_db)):
    project_id = data.get("project_id")
    commit_hash = data.get("commit_hash")
    docker_image = data.get("docker_image")
    
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    from app.services.deployment_service import DeploymentService
    from app.repositories.deployment_repository import DeploymentRepository
    service = DeploymentService(DeploymentRepository(db))
    dep = await service.trigger_deployment(project, commit_hash=commit_hash or "ci-head", commit_message="Triggered by CI/CD build", docker_image=docker_image)
    return {"status": "accepted", "deployment_id": dep.id}

@router.post("/api/ci/deployment-failed")
async def ci_deployment_failed(data: dict, db = Depends(get_db)):
    project_id = data.get("project_id")
    
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalars().first()
    if project:
        project.status = "FAILED"
        await db.commit()
    return {"status": "recorded"}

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
            
            from app.services.deployment_service import DeploymentService
            from app.repositories.deployment_repository import DeploymentRepository
            service = DeploymentService(DeploymentRepository(db))
            await service.trigger_deployment(project, commit_hash=sha, commit_message=msg)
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

    # Real build success rate based on completed (SUCCESS + FAILED) deployments
    completed_builds = successful_deployments + failed_deployments
    build_success_rate = round((successful_deployments / completed_builds) * 100, 1) if completed_builds > 0 else None

    # Check live agent heartbeat (connected if heartbeat within last 45s)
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

    # Real 7-day deployment activity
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

    return {
        "project_id": project.id,
        "project_name": project.project_name,
        "status": project.status,
        "application_port": project.application_port,
        "deployment_url": project.deployment_url,
    }
