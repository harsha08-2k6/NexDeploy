# Setup Guide

## Requirements

- Windows 11
- Docker Desktop (already installed)
- Python 3.11+
- Node.js 20+
- Git

## Step 1 - GitHub OAuth App

1. GitHub Settings → Developer settings → OAuth Apps → New OAuth App
2. Application name: `NexDeploy`
3. Homepage URL: `http://localhost:5173`
4. Callback URL: `http://localhost:8000/auth/github/callback`
5. Click Register. Save the **Client ID** and **Client Secret**.

## Step 2 - Configure Environment

```powershell
cd nexdeploy
.\scripts\setup.ps1
notepad .env
```

Fill in:
```
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
```

## Step 3 - Start Control Plane

```powershell
.\scripts\start.ps1
```

This starts PostgreSQL, FastAPI backend, React frontend, Nginx, Prometheus, and Grafana.

## Step 4 - Start Deployment Agent

Open a new PowerShell window:

```powershell
cd deployment-agent
pip install -r requirements.txt
copy .env.example .env
python agent.py
```

## Step 5 - Open Dashboard

Navigate to: http://localhost:5173

Click **Sign In with GitHub** and authorize.

## Verification

- Backend health: http://localhost:8000/health
- API docs: http://localhost:8000/docs
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3001 (admin / admin)
