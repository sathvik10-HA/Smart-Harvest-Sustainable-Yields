# =============================================================================
# Smart Harvest - One-command dev launcher
# =============================================================================
# Usage:
#   .\start-dev.ps1              # start backend (if needed) + frontend on :3000
#   .\start-dev.ps1 -Stop        # stop the servers this script started
# =============================================================================

param(
    [switch]$Stop
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$PidFile = Join-Path $Root ".dev-pids.txt"

function Test-Port([int]$Port) {
    return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

if ($Stop) {
    if (Test-Path $PidFile) {
        Get-Content $PidFile | ForEach-Object {
            $procId = [int]$_
            $p = Get-Process -Id $procId -ErrorAction SilentlyContinue
            if ($p) { Stop-Process -Id $procId -Force; Write-Host "Stopped PID $procId ($($p.ProcessName))" }
        }
        Remove-Item $PidFile -Force
    }
    Write-Host "Dev servers stopped." -ForegroundColor Green
    exit 0
}

$started = @()

# Backend (FastAPI on port 8000)
if (Test-Port 8000) {
    Write-Host "Backend already running on http://127.0.0.1:8000 - skipping." -ForegroundColor DarkGray
} else {
    $backendDir = Join-Path $Root "backend"
    $venvPy = Join-Path $Root "venv\Scripts\python.exe"
    $py = if (Test-Path $venvPy) { $venvPy } else { "python" }
    $proc = Start-Process -FilePath $py -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload" `
        -WorkingDirectory $backendDir -PassThru -WindowStyle Minimized
    $started += $proc.Id
    Write-Host "Backend started (PID $($proc.Id)) -> http://127.0.0.1:8000 (docs at /docs)" -ForegroundColor Cyan
    Start-Sleep -Seconds 3
}

# Frontend (static server on port 3000)
if (Test-Port 3000) {
    Write-Host "Frontend already running on http://127.0.0.1:3000 - skipping." -ForegroundColor DarkGray
} else {
    # Correct syntax: the port is a positional argument and --bind is its own
    # flag. The common mistake is typing "3000bind" as a single token.
    $proc = Start-Process -FilePath "python" -ArgumentList "-m", "http.server", "--bind", "127.0.0.1", "3000" `
        -WorkingDirectory (Join-Path $Root "frontend") -PassThru -WindowStyle Minimized
    $started += $proc.Id
    Write-Host "Frontend started (PID $($proc.Id)) -> http://127.0.0.1:3000" -ForegroundColor Cyan
}

if ($started.Count -gt 0) {
    $started | Set-Content $PidFile
}

Write-Host ""
Write-Host "Open http://127.0.0.1:3000 in your browser." -ForegroundColor Green
Write-Host "Run '.\start-dev.ps1 -Stop' to stop the servers started by this script." -ForegroundColor DarkGray
