Write-Host "==============================================" -ForegroundColor Cyan
Write-Host " NexDeploy - Windows 11 Setup Script  " -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

# 1. Check requirements
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error "Docker Desktop is not installed or not in PATH. Please install Docker Desktop."
    exit 1
}

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Error "Python 3 is not found in PATH. Please install Python 3.11+."
    exit 1
}

# 2. Setup .env from .env.example if missing
if (-not (Test-Path ".env")) {
    Write-Host "Generating root .env from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
}

if (-not (Test-Path "backend/.env")) {
    Write-Host "Generating backend/.env..." -ForegroundColor Yellow
    Copy-Item "backend/.env.example" "backend/.env"
}

if (-not (Test-Path "deployment-agent/.env")) {
    Write-Host "Generating deployment-agent/.env..." -ForegroundColor Yellow
    Copy-Item "deployment-agent/.env.example" "deployment-agent/.env"
}

Write-Host "Setup complete! Run .\scripts\start.ps1 to start the platform." -ForegroundColor Green
