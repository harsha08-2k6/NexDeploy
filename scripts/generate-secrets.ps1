$secret = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
$agentSecret = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))

Write-Host "Generated SECRET_KEY: $secret" -ForegroundColor Green
Write-Host "Generated AGENT_SHARED_SECRET: $agentSecret" -ForegroundColor Green
