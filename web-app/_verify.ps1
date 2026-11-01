$ErrorActionPreference = 'SilentlyContinue'
$webapp = 'c:\Users\sathv\OneDrive\Desktop\Smart harvest\web-app'
$logs   = Join-Path $webapp '.smoke-logs'
$bin    = Join-Path $webapp 'node_modules\next\dist\bin\next'

Set-Location $webapp

Write-Output '=== 1. typecheck ==='
npm run typecheck 2>&1 | Select-Object -Last 6

Write-Output '=== 2. production build ==='
npm run build 2>&1 | Select-Object -Last 18

Write-Output '=== 3. restart the production server on 5600 ==='
$conn = Get-NetTCPConnection -LocalPort 5600 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($conn) {
  Write-Output ('stopping pid ' + $conn.OwningProcess)
  Stop-Process -Id $conn.OwningProcess -Force
}
Start-Sleep -Seconds 3
Start-Process -FilePath 'C:\Program Files\nodejs\node.exe' `
  -ArgumentList ('"' + $bin + '"'), 'start', '--port', '5600' `
  -WorkingDirectory $webapp -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $logs 'next.out.log') `
  -RedirectStandardError (Join-Path $logs 'next.err.log')

for ($i = 0; $i -lt 40; $i++) {
  try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1:5600/settings' -UseBasicParsing -TimeoutSec 10
    if ($r.StatusCode -eq 200) { Write-Output 'prod server up'; break }
  } catch { }
  Start-Sleep -Seconds 2
}

Write-Output '=== 4. runtime probe, one reused tab ==='
$env:APP_BASE = 'http://127.0.0.1:5600'
node _cdp.mjs home,dashboard,fieldmap,disease,sensors,weather,recs,alerts,digest,settings 20000
