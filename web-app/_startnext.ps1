$ErrorActionPreference = 'SilentlyContinue'
$webapp = 'c:\Users\sathv\OneDrive\Desktop\Smart harvest\web-app'
$logs   = Join-Path $webapp '.smoke-logs'
$bin    = Join-Path $webapp 'node_modules\next\dist\bin\next'

Start-Process -FilePath 'C:\Program Files\nodejs\node.exe' `
  -ArgumentList ('"' + $bin + '"'), 'start', '--port', '5600' `
  -WorkingDirectory $webapp -WindowStyle Hidden `
  -RedirectStandardOutput (Join-Path $logs 'next.out.log') `
  -RedirectStandardError (Join-Path $logs 'next.err.log')

for ($i = 0; $i -lt 40; $i++) {
  try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1:5600/settings' -UseBasicParsing -TimeoutSec 10
    if ($r.StatusCode -eq 200) {
      Write-Output ('next 5600 UP, html bytes=' + $r.Content.Length)
      $scripts = ([regex]::Matches($r.Content, '<script')).Count
      Write-Output ('script tags=' + $scripts)
      exit 0
    }
  } catch { }
  Start-Sleep -Seconds 2
}
Write-Output 'next 5600 NEVER CAME UP'
Get-Content (Join-Path $logs 'next.err.log') -Tail 20
