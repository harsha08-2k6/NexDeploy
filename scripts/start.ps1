Write-Host "Starting NexDeploy Control Plane..." -ForegroundColor Cyan
docker compose up -d

Write-Host "`nControl Plane running:" -ForegroundColor Green
Write-Host "Frontend:   http://localhost:5173 (or http://localhost)" -ForegroundColor White
Write-Host "Backend:    http://localhost:8000" -ForegroundColor White
Write-Host "Swagger:    http://localhost:8000/docs" -ForegroundColor White
Write-Host "Prometheus: http://localhost:9090" -ForegroundColor White
Write-Host "Grafana:    http://localhost:3001" -ForegroundColor White

Write-Host "`nTo start the Local Deployment Agent on Windows 11:" -ForegroundColor Yellow
Write-Host "cd deployment-agent; python -m pip install -r requirements.txt; python agent.py" -ForegroundColor Yellow
