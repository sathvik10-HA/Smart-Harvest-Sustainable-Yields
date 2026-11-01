$ErrorActionPreference = 'SilentlyContinue'
$root    = 'c:\Users\sathv\OneDrive\Desktop\Smart harvest'
$backend = Join-Path $root 'backend'
$webapp  = Join-Path $root 'web-app'
$logs    = Join-Path $webapp '.smoke-logs'
New-Item -ItemType Directory -Force -Path $logs | Out-Null

Write-Output '--- stopping the dev uvicorn so the CORS allow-list reloads ---'
Get-CimInstance Win32_Process -Filter "Name='python.exe'" |
  Where-Object { $_.CommandLine -match 'uvicorn app\.main:app' } |
  ForEach-Object {
    Write-Output ('stopping pid ' + $_.ProcessId)
    Stop-Process -Id $_.ProcessId -Force
  }
Start-Sleep -Seconds 3

Write-Output '--- starting backend ---'
Start-Process -FilePath (Join-Path $root 'venv\Scripts\python.exe') `
  -ArgumentList '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000' `
  -WorkingDirectory $backend -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $logs 'uvicorn.out.log') `
  -RedirectStandardError (Join-Path $logs 'uvicorn.err.log')

Write-Output '--- starting production web server on 5600 ---'
Start-Process -FilePath 'C:\Program Files\nodejs\node.exe' `
  -ArgumentList (Join-Path $webapp 'node_modules\next\dist\bin\next'), 'start', '--port', '5600' `
  -WorkingDirectory $webapp -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $logs 'next.out.log') `
  -RedirectStandardError (Join-Path $logs 'next.err.log')

function Wait-Url($label, $url, $tries) {
  for ($i = 0; $i -lt $tries; $i++) {
    try {
      $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 10
      if ($r.StatusCode -eq 200) { Write-Output ($label + ' UP after ' + $i + ' tries'); return }
    } catch { }
    Start-Sleep -Seconds 2
  }
  Write-Output ($label + ' NEVER CAME UP')
}

Wait-Url 'backend 8000' 'http://127.0.0.1:8000/api/v1/health' 45
Wait-Url 'next 5600'    'http://127.0.0.1:5600/settings'       45

Write-Output '--- CORS echo for the 5600 origin ---'
foreach ($p in '/api/v1/health', '/api/v1/farms') {
  $r = Invoke-WebRequest -Uri ('http://127.0.0.1:8000' + $p) -Headers @{ Origin = 'http://127.0.0.1:5600' } -UseBasicParsing -TimeoutSec 30
  Write-Output ($p + ' | ' + $r.StatusCode + ' | acao=' + $r.Headers['Access-Control-Allow-Origin'])
}
