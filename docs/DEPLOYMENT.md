# Deployment Guide

## Deploying a React + Vite Application

1. Push your React + Vite app to a public GitHub repository
2. Sign in to NexDeploy dashboard
3. Click **New Project** → Select your repository
4. Auto-detection will identify **React + Vite**
5. Confirm build command (`npm run build`) and port (80)
6. Click **Confirm & Deploy**

The platform will:
- Create a deployment record
- Queue a job for the local agent
- Agent pulls the GHCR image (or builds locally)
- Container starts on a free port (e.g., 3100)
- Health check passes → Dashboard shows green status and URL

## GitHub Actions Auto-Deploy

For automatic redeploy on git push:
1. After project creation, click **Analyze** to get the generated workflow
2. Add the workflow file to your repo under `.github/workflows/`
3. Add these GitHub Secrets in your repo settings:
   - `NEXDEPLOY_BACKEND_URL` = `http://your-public-backend-url`
   - `NEXDEPLOY_PROJECT_ID` = your project ID from the dashboard

## Manual Redeploy

From the Project Details page, click **Redeploy**.

## Rollback

From Deployment Details, click **Rollback** to re-queue the previous image.

## GitHub Webhook (Auto-deploy on push)

Configure your GitHub repo webhook:
- Payload URL: `http://your-backend-url/webhooks/github`
- Content type: `application/json`
- Events: Just the push event

## Public Access via Cloudflare Quick Tunnel

For temporary public URLs (demo purposes only):

```powershell
# Install cloudflared
winget install cloudflare.cloudflared

# Expose your backend
cloudflared tunnel --url http://localhost:8000
```

This provides a temporary `*.trycloudflare.com` URL. Update `BACKEND_URL` in `.env` and restart.
