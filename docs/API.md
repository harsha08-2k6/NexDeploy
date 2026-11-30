# API Reference

Base URL: `http://localhost:8000`

## Authentication

| Method | Path | Description |
|--------|------|-------------|
| GET | `/auth/github/login` | Returns GitHub OAuth redirect URL |
| GET | `/auth/github/callback` | OAuth callback, sets HTTP-only JWT cookie |
| GET | `/auth/me` | Returns current authenticated user |
| POST | `/auth/logout` | Clears session cookie |

## GitHub Integration

| Method | Path | Description |
|--------|------|-------------|
| GET | `/github/repositories` | List user GitHub repositories |
| GET | `/github/repositories/{owner}/{repo}/branches` | List repository branches |
| GET | `/github/repositories/{owner}/{repo}/contents` | Browse repository contents |
| POST | `/github/analyze` | Detect framework, commands, and generate Dockerfile preview |

## Projects

| Method | Path | Description |
|--------|------|-------------|
| POST | `/projects` | Create project |
| GET | `/projects` | List user projects |
| GET | `/projects/{id}` | Get project details |
| GET | `/projects/{id}/env` | Get decrypted environment variables & health check path |
| PATCH | `/projects/{id}` | Update project & encrypted environment variables |
| DELETE | `/projects/{id}` | Delete project |
| POST | `/projects/{id}/analyze` | Analyze repository & generate CI workflow |
| POST | `/projects/{id}/deploy` | Trigger deployment |
| POST | `/projects/{id}/restart` | Queue restart job |
| POST | `/projects/{id}/stop` | Stop container and queue stop job |

## Deployments

| Method | Path | Description |
|--------|------|-------------|
| GET | `/deployments` | List all user deployments (with diagnostics & metadata) |
| GET | `/deployments/{id}` | Get deployment details, failure diagnostics & scan status |
| GET | `/deployments/{id}/logs` | Get structured logs |
| POST | `/deployments/{id}/restart` | Queue restart job |
| POST | `/deployments/{id}/rollback` | Rollback to a previously `SUCCESS` deployment image |
| POST | `/deployments/{id}/cancel` | Cancel queued deployment |

## Deployment Agent

| Method | Path | Description |
|--------|------|-------------|
| POST | `/agent/register` | Register agent (`AGENT_SHARED_SECRET`), returns one-time token |
| GET | `/agent/agents` | List registered agents (user auth) |
| POST | `/agent/agents/{id}/rotate-token` | Rotate agent token (returns new token once) |
| POST | `/agent/agents/{id}/revoke` | Revoke an agent token immediately |
| POST | `/agent/heartbeat` | Send heartbeat (agent token auth) |
| GET | `/agent/jobs` | Poll for pending, retrying, or lease-expired jobs |
| POST | `/agent/jobs/{id}/claim` | Atomically claim a job with lease expiration |
| POST | `/agent/jobs/{id}/status` | Report job status, failure diagnostics, or transient retry |
| POST | `/agent/jobs/{id}/logs` | Submit log entries |
| POST | `/agent/metrics` | Report local Docker container CPU, memory, uptime & restarts |

## CI/CD Callbacks & Webhooks

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/ci/deployment-ready` | Called by GitHub Actions on success (includes Trivy scan status) |
| POST | `/api/ci/deployment-failed` | Called by GitHub Actions on build or Trivy policy failure |
| POST | `/webhooks/github` | GitHub push webhook (triggers automated redeploy) |

## Monitoring

| Method | Path | Description |
|--------|------|-------------|
| GET | `/monitoring/overview` | Aggregate dashboard statistics & real agent status |
| GET | `/monitoring/projects/{id}` | Latest local Docker container metrics for a project |
| GET | `/health` | Service health check |
| GET | `/ready` | Service readiness check |
