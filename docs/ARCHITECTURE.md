# System Architecture

## Overview

NexDeploy consists of three independent layers:

### 1. Control Plane
- React frontend communicates with FastAPI backend
- Backend manages users, projects, deployments, and agent jobs in PostgreSQL
- GitHub OAuth for authentication; tokens encrypted with Fernet at rest

### 2. CI/CD Pipeline
- GitHub Actions builds Docker images on code push
- Images tagged with commit SHA and pushed to GHCR
- Workflow notifies the control plane via HTTP callback

### 3. Local Deployment Agent
- Python process running on Windows 11
- Polls control plane for pending deployment jobs over outbound HTTPS
- Claims jobs, pulls GHCR images, runs containers in Docker Desktop
- Reports health check results and deployment URLs back to backend

## Data Flow

```
GitHub Push
   → GitHub Actions builds image
   → Pushes to ghcr.io/<owner>/<repo>:<sha>
   → POST /api/ci/deployment-ready → Backend queues DeploymentJob
   → Python Agent polls GET /agent/jobs
   → Agent claims job via POST /agent/jobs/{id}/claim
   → Agent pulls image, allocates port, starts container
   → Agent health checks container
   → Agent reports SUCCESS via POST /agent/jobs/{id}/status
   → Backend updates project.status = RUNNING, sets deployment_url
   → Dashboard shows live URL
```

## Database Schema

- **users**: GitHub identity, encrypted OAuth token
- **projects**: Repository info, framework, build/start commands, status
- **deployments**: Per-deploy record with status, logs, URL
- **deployment_configs**: Build config and encrypted env vars per project
- **deployment_jobs**: Queued work items polled by agents
- **deployment_agents**: Registered agent records with hashed tokens
- **deployment_logs**: Structured log stream per deployment
