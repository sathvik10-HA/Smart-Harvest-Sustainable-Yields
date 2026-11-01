$ErrorActionPreference = 'SilentlyContinue'
$base = 'http://127.0.0.1:8000/api/v1/weather/open-meteo/forecast?lat=12.5218&lon=76.8951'
Write-Output '=== plain forecast x6 ==='
for ($i = 1; $i -le 6; $i++) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  try {
    $r = Invoke-WebRequest -Uri $base -UseBasicParsing -TimeoutSec 60
    $sw.Stop()
    Write-Output ("try {0} | {1} | {2} ms | {3} bytes" -f $i, $r.StatusCode, [int]$sw.ElapsedMilliseconds, $r.Content.Length)
  } catch {
    $sw.Stop()
    $resp = $_.Exception.Response
    $status = if ($resp) { [int]$resp.StatusCode } else { 'n/a' }
    $body = ''
    try { $body = (New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd() } catch {}
    Write-Output ("try {0} | FAIL {1} | {2} ms | {3}" -f $i, $status, [int]$sw.ElapsedMilliseconds, $body.Substring(0, [Math]::Min(200, $body.Length)))
  }
  Start-Sleep -Seconds 2
}
Write-Output '=== with location param x3 ==='
for ($i = 1; $i -le 3; $i++) {
  try {
    $r = Invoke-WebRequest -Uri ($base + '&location=Mandya%2C%20Karnataka') -UseBasicParsing -TimeoutSec 60
    Write-Output ("try {0} | {1} | {2} bytes" -f $i, $r.StatusCode, $r.Content.Length)
  } catch {
    $resp = $_.Exception.Response
    $body = ''
    try { $body = (New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd() } catch {}
    Write-Output ("try {0} | FAIL {1} | {2}" -f $i, [int]$resp.StatusCode, $body.Substring(0, [Math]::Min(200, $body.Length)))
  }
  Start-Sleep -Seconds 2
}
