# NexDeploy

A self-service application deployment platform inspired by Vercel and Railway. Connect a GitHub repository, select a branch, and deploy automatically using GitHub Actions, GHCR, and local Docker Desktop.

## Architecture

```mermaid
flowchart LR
    Dev["Developer\nGitHub Push"] --> GHA["GitHub Actions\nCI Pipeline"]
    GHA --> GHCR["GitHub Container\nRegistry - GHCR"]
    GHA -->|CI Callback| Backend
    
    subgraph ControlPlane["Control Plane - Local Docker"]
        Frontend["React + Vite\nlocalhost:5173"] --> Backend["FastAPI\nlocalhost:8000"]
        Backend --> DB["PostgreSQL\nlocalhost:5432"]
    end
    
    subgraph AgentLayer["Local Deployment Agent"]
        Agent["Python Agent"] -->|Poll Jobs| Backend
        Agent -->|Pull Image| GHCR
        Agent --> DockerDesktop["Docker Desktop\nWindows 11"]
        DockerDesktop --> App["Running App\nlocalhost:3100+"]
    end
```

## Features

- GitHub OAuth login
- Repository detection and framework auto-identification
- Dockerfile generation for React, Node.js, Python, Django, FastAPI, Spring Boot
- GitHub Actions CI/CD workflow generation
- GHCR image publishing with commit SHA tags
- Local deployment agent with job polling and health checks
- Real-time deployment logs and status updates
- Restart, stop, rollback operations
- Prometheus and Grafana monitoring
- Zero paid infrastructure required

## Stack

- **Frontend**: React 18, Vite, React Router, Axios, Recharts, Lucide
- **Backend**: FastAPI, SQLAlchemy, PostgreSQL, Alembic, HTTPX
- **Auth**: GitHub OAuth + HTTP-only JWT cookies
- **CI/CD**: GitHub Actions, Docker Buildx, GHCR
- **Agent**: Python, Docker SDK, httpx
- **Monitoring**: Prometheus, Grafana

## Prerequisites

- Windows 11 with Docker Desktop installed and running
- Python 3.11+ in PATH
- Node.js 20+ in PATH
- A GitHub account

## GitHub OAuth Setup

1. Go to GitHub Settings → Developer settings → OAuth Apps → New OAuth App
2. Set **Homepage URL** to `http://localhost:5173`
3. Set **Authorization callback URL** to `http://localhost:8000/auth/github/callback`
4. Copy the Client ID and Client Secret into your `.env`

## Installation

```powershell
# Clone repo and enter directory
cd nexdeploy

# Run setup script
.\scripts\setup.ps1

# Edit .env with your GitHub Client ID and Client Secret
notepad .env

# Start the control plane
.\scripts\start.ps1
```

## Deployment Agent Setup

```powershell
cd deployment-agent
pip install -r requirements.txt
copy .env.example .env
python agent.py
```

## Useful URLs

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:5173 |
| API Docs | http://localhost:8000/docs |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 (admin/admin) |

## Supported Frameworks

| Framework | Detected Via |
|-----------|-------------|
| React + Vite | vite.config.js or vite in package.json |
| Node.js | package.json |
| FastAPI | requirements.txt with fastapi |
| Django | manage.py |
| Python | requirements.txt |
| Spring Boot (Maven) | pom.xml |
| Spring Boot (Gradle) | build.gradle |

## Security Notes

- Docker socket is never exposed publicly
- Deployment agent uses outbound-only HTTPS to control plane
- GitHub OAuth tokens encrypted at rest using Fernet
- Webhook signatures validated using HMAC-SHA256
- All project data isolated per authenticated user

## Zero-Cost Architecture

All components run on free infrastructure:
- Local Docker Desktop (free tier)
- GitHub Actions (free for public repos, 2,000 min/month for private)
- GHCR (free for public repos)
- Local PostgreSQL, Prometheus, Grafana
