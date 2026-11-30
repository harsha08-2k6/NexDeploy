# API Reference

Base URL: `http://localhost:8000`

## Authentication

| Method | Path | Description |
|--------|------|-------------|
| GET | /auth/github/login | Returns GitHub OAuth redirect URL |
| GET | /auth/github/callback | OAuth callback, sets JWT cookie |
| GET | /auth/me | Returns current authenticated user |
| POST | /auth/logout | Clears session cookie |

## GitHub Integration

| Method | Path | Description |
|--------|------|-------------|
| GET | /github/repositories | List user GitHub repos |
| GET | /github/repositories/{owner}/{repo}/branches | List branches |
| GET | /github/repositories/{owner}/{repo}/contents | Browse contents |

## Projects

| Method | Path | Description |
|--------|------|-------------|
| POST | /projects | Create project |
| GET | /projects | List user projects |
| GET | /projects/{id} | Get project details |
| PATCH | /projects/{id} | Update project |
| DELETE | /projects/{id} | Delete project |
| POST | /projects/{id}/analyze | Analyze repository |
| POST | /projects/{id}/deploy | Trigger deployment |

## Deployments

| Method | Path | Description |
|--------|------|-------------|
| GET | /deployments | List all user deployments |
| GET | /deployments/{id} | Get deployment details |
| GET | /deployments/{id}/logs | Get structured logs |
| POST | /deployments/{id}/restart | Queue restart job |
| POST | /deployments/{id}/rollback | Redeploy previous image |
| POST | /deployments/{id}/cancel | Cancel queued deployment |

## Deployment Agent

| Method | Path | Description |
|--------|------|-------------|
| POST | /agent/register | Register agent (shared secret auth) |
| POST | /agent/heartbeat | Send heartbeat (agent token auth) |
| GET | /agent/jobs | Poll for pending jobs |
| POST | /agent/jobs/{id}/claim | Claim a job |
| POST | /agent/jobs/{id}/status | Report job status |
| POST | /agent/jobs/{id}/logs | Submit log entries |

## CI/CD Callbacks

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/ci/deployment-ready | Called by GitHub Actions on success |
| POST | /api/ci/deployment-failed | Called by GitHub Actions on failure |

## Monitoring

| Method | Path | Description |
|--------|------|-------------|
| GET | /monitoring/overview | Aggregate dashboard statistics |
| GET | /monitoring/projects/{id} | Project health metrics |
| GET | /health | Service health check |
| GET | /ready | Service readiness check |

## Webhooks

| Method | Path | Description |
|--------|------|-------------|
| POST | /webhooks/github | GitHub push webhook (triggers redeploy) |
