# Troubleshooting

## Docker containers not starting

```powershell
docker compose logs backend
docker compose logs postgres
```

Ensure Docker Desktop is running and you have enough memory allocated (at least 4 GB).

## GitHub OAuth callback fails

- Verify `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `.env`
- Confirm callback URL in GitHub OAuth App matches exactly: `http://localhost:8000/auth/github/callback`
- Check backend logs: `docker compose logs backend`

## Repositories not loading

The GitHub OAuth scope must include `repo`. Re-login to refresh the token if you granted minimal scopes initially.

## Deployment Agent cannot connect to backend

- Confirm backend is running: `curl http://localhost:8000/health`
- Check `BACKEND_URL` in `deployment-agent/.env`
- Ensure no firewall blocks port 8000 locally

## Docker image pull fails in agent

- Run `docker login ghcr.io -u <github-username>` for private repos
- Public repos on GHCR require no authentication

## Database errors on startup

```powershell
.\scripts\reset-database.ps1
.\scripts\start.ps1
```

## Port already in use

```powershell
netstat -ano | findstr :5173
netstat -ano | findstr :8000
```

Kill the conflicting process or change the port in `docker-compose.yml`.

## Frontend shows blank page

Check browser console for CORS errors. Ensure `FRONTEND_URL` in `.env` matches the actual frontend origin (`http://localhost:5173`).
