Write-Host "Resetting NexDeploy database and containers..." -ForegroundColor Red
docker compose down -v
Write-Host "Database wiped. Run .\scripts\start.ps1 to restart fresh." -ForegroundColor Green
