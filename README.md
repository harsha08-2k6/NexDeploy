# NexDeploy

**Self-Hosted Container Deployment Control Plane** — *From GitHub to Local Docker, Automatically.*

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![JavaScript](https://img.shields.io/badge/JavaScript-JSX-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Desktop-2496ED?style=flat-square&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI%2FCD-2088FF?style=flat-square&logo=github-actions&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-Reverse_Proxy-009639?style=flat-square&logo=nginx&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-E6522C?style=flat-square&logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-Dashboards-F46800?style=flat-square&logo=grafana&logoColor=white)

NexDeploy is a self-service application deployment platform inspired by Vercel and Railway. Connect a GitHub repository, select a branch, and NexDeploy automatically inspects the codebase, detects the framework, synthesizes a multi-stage Dockerfile and GitHub Actions CI/CD workflow, publishes container images to GitHub Container Registry (GHCR), and deploys containers locally on Windows 11 via Docker Desktop using an outbound-only Python deployment agent.

Built on a strict **₹0 infrastructure budget** with full user isolation, encrypted environment variables, live streaming logs, and Prometheus + Grafana observability.

---

## Architecture

NexDeploy separates responsibilities into three decoupled layers so the control plane never exposes the local Docker socket or executes arbitrary repository shell commands:

```mermaid
flowchart LR
    Dev["Developer\nGitHub Push"] --> GHA["GitHub Actions\nDocker Buildx"]
    GHA --> GHCR["GitHub Container Registry\nghcr.io"]
    GHA -->|CI Callback| Backend

    subgraph ControlPlane["Control Plane"]
        Frontend["React + Vite\nlocalhost:5173"] --> Backend["FastAPI API\nlocalhost:8000"]
        Backend --> DB["PostgreSQL\nlocalhost:5432"]
        Nginx["Nginx Reverse Proxy\nlocalhost:80"] --> Frontend
        Nginx --> Backend
        Prometheus["Prometheus\nlocalhost:9090"] --> Backend
        Grafana["Grafana\nlocalhost:3001"] --> Prometheus
    end

    subgraph AgentLayer["Local Execution (Windows 11)"]
        Agent["Python Deployment Agent"] -->|Outbound HTTPS Poll| Backend
        Agent -->|Pull Verified Image| GHCR
        Agent --> Docker["Docker Desktop"]
        Docker --> App["Live Container\nlocalhost:3100–3200"]
    end
```

---

## Key Capabilities

- **GitHub OAuth & Repository Discovery**: Secure OAuth login with HTTP-only JWT cookies, encrypted OAuth tokens at rest (Fernet), and live repository/branch browsing.
- **Automatic Framework Detection**: Inspects `package.json`, `vite.config.*`, `requirements.txt`, `manage.py`, `pom.xml`, and `build.gradle` to detect frameworks with confidence scoring.
- **Zero-Config Dockerfile & CI/CD Generation**: Synthesizes production multi-stage Dockerfiles and GitHub Actions workflows (pinned actions, commit-SHA image tagging, GHCR push, and control-plane callbacks).
- **4-Step Deployment Wizard**:
  1. **Connect Repository** — Searchable GitHub repo list with language, visibility, and default branch metadata.
  2. **Configure Project** — Auto-detected framework, build/start commands, port, health check path, and encrypted environment variables.
  3. **Review Deployment** — Configuration summary and live generated Dockerfile preview.
  4. **Deploy & Monitor** — 5-stage pipeline stepper (`Queued → Building → Image Published → Container Started → Health Check Passed`) and live log stream.
- **Full Lifecycle Management**: Dedicated tabbed project workspace (**Overview**, **Deployments** table, **Logs**, **Environment** with masked secret reveal, **Settings**) with **Redeploy**, **Restart**, **Stop**, **Rollback**, and **Delete** controls.
- **Developer Terminal Log Viewer**: Monospace (`JetBrains Mono`) log stream with severity color coding (`INFO`, `BUILD`, `WARNING`, `ERROR`, `OK`), search, level filters, auto-scroll toggle, copy, and `.log` export.
- **Real Infrastructure Telemetry**: Live dashboard metrics computed directly from PostgreSQL and agent heartbeats (active containers, real build success rate, 7-day deployment activity, and agent connection state).

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, Vite, JavaScript (JSX), React Router, Axios, Recharts, Lucide Icons, Midnight Circuit CSS Design System |
| **Backend** | Python 3.11+, FastAPI, SQLAlchemy, Pydantic, PostgreSQL, Alembic, HTTPX, Cryptography (Fernet), python-jose |
| **CI/CD & Registry** | GitHub Actions, Docker Buildx, GitHub Container Registry (`ghcr.io`) |
| **Deployment Agent** | Python, Docker SDK for Python, HTTPX, Socket Port Manager, HTTP Health Checker |
| **Infrastructure & Monitoring** | Docker Compose, Nginx, Prometheus, Grafana, Windows PowerShell scripts |

---

## Supported Frameworks

| Framework | Detection Signals | Default Port | Health Check |
|-----------|------------------|--------------|--------------|
| **React + Vite** | `vite.config.js` / `vite.config.ts` or `react` + `vite` in `package.json` | `80` (Nginx) | `/` |
| **Node.js** | `package.json` | `3000` | `/` |
| **FastAPI** | `fastapi` in `requirements.txt` | `8000` | `/health` |
| **Django** | `manage.py` or `django` in `requirements.txt` | `8000` | `/` |
| **Python** | `requirements.txt` / `pyproject.toml` | `5000` | `/` |
| **Spring Boot (Maven)** | `pom.xml` | `8080` | `/actuator/health` |
| **Spring Boot (Gradle)** | `build.gradle` / `build.gradle.kts` | `8080` | `/actuator/health` |

---

## Project Structure

```text
NexDeploy/
├── frontend/                   # React + Vite control plane UI
│   ├── public/                 # Transparent brand logo & favicon
│   └── src/
│       ├── components/         # Common UI primitives, layout, project & deployment components
│       ├── context/            # AuthContext & ToastContext
│       ├── hooks/              # useAuth, useProjects, useDeployments
│       ├── pages/              # Landing, Login, Dashboard, Projects, NewProject, ProjectDetails, Deployments, etc.
│       ├── services/           # Axios API clients
│       └── utils/              # Date formatting & status helpers
├── backend/                    # FastAPI control plane API
│   ├── app/
│   │   ├── api/routes/         # Auth, GitHub, Projects, Deployments, Agent, Monitoring, Health
│   │   ├── core/               # Settings, JWT & Fernet encryption, structured logging
│   │   ├── database/           # SQLAlchemy engine & schema initialization
│   │   ├── models/             # User, Project, Deployment, DeploymentConfig, Job, Agent, Log
│   │   ├── repositories/       # Data access layer
│   │   └── services/           # GitHub API, framework detector, deployment & webhook services
│   └── tests/                  # Pytest suite
├── deployment-agent/           # Local Windows 11 Docker execution agent
│   ├── agent.py                # Registration, heartbeat & job polling loop
│   ├── deployment_executor.py  # State machine for DEPLOY, RESTART, STOP
│   ├── docker_manager.py       # Docker SDK wrapper
│   ├── health_checker.py       # HTTP health probe
│   └── port_manager.py         # Free localhost port allocator (3100–3200)
├── deployment-templates/       # Multi-stage Dockerfiles per framework
├── infrastructure/             # Nginx, Prometheus & Grafana provisioning configs
├── .github/workflows/          # Backend CI, Frontend CI & Deployment workflow templates
├── scripts/                    # PowerShell setup, start, stop, DB reset & secret generation
└── docs/                       # Architecture, API, Setup, Deployment & Troubleshooting guides
```

---

## Prerequisites

- **OS**: Windows 11
- **Docker Desktop**: Installed and running
- **Python**: 3.11+ in `PATH`
- **Node.js**: 20+ in `PATH`
- **GitHub Account**: With a free GitHub OAuth App

---

## Quick Start (Windows 11)

### 1. Create a GitHub OAuth App

1. Open **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set **Homepage URL** to `http://localhost:5173`.
3. Set **Authorization callback URL** to `http://localhost:8000/auth/github/callback`.
4. Copy the **Client ID** and **Client Secret**.

### 2. Configure Environment

```powershell
git clone https://github.com/harsha08-2k6/NexDeploy.git
cd NexDeploy
.\scripts\setup.ps1
```

Edit `.env` and `backend/.env` to add your `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. You can generate strong local keys with:

```powershell
.\scripts\generate-secrets.ps1
```

### 3. Start the Control Plane

**Option A — Docker Compose (Full Stack + Monitoring):**

```powershell
.\scripts\start.ps1
```

**Option B — Local Development Mode:**

```powershell
# Terminal 1: Backend API
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Terminal 2: Frontend UI
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

### 4. Start the Local Deployment Agent

```powershell
cd deployment-agent
pip install -r requirements.txt
copy .env.example .env
python agent.py
```

---

## Service Endpoints

| Service | URL |
|---------|-----|
| **NexDeploy Dashboard** | http://localhost:5173 |
| **Control Plane API** | http://localhost:8000 |
| **OpenAPI / Swagger Docs** | http://localhost:8000/docs |
| **Nginx Reverse Proxy** | http://localhost:80 |
| **Prometheus** | http://localhost:9090 |
| **Grafana** | http://localhost:3001 (`admin` / `admin`) |

---

## Security Architecture

- **No Public Docker Socket**: The FastAPI backend never connects to the Docker daemon; only the local agent communicates with Docker Desktop.
- **Outbound-Only Agent**: The deployment agent initiates all requests over outbound HTTPS and authenticates using a hashed bearer token.
- **Encrypted Secrets**: GitHub OAuth access tokens and per-project environment variables are encrypted at rest using Fernet symmetric encryption.
- **User Isolation & Auth**: All project, deployment, log, and environment endpoints enforce ownership checks via server-validated JWTs stored in HTTP-only cookies.
- **Webhook Verification**: GitHub push webhooks support HMAC-SHA256 signature verification.

---

## Documentation

- [System Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Setup Guide](docs/SETUP.md)
- [Deployment & Cloudflare Tunnel Guide](docs/DEPLOYMENT.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)

---

## Author

Built by **[Tamalampudi Siva Harsha Vardhan Reddy](https://sivaharshavardhanreddys-portfolio.vercel.app/)** — view more projects and engineering work on my portfolio.

## License

Licensed under the [MIT License](LICENSE).
