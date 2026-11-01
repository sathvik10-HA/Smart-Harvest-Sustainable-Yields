$ErrorActionPreference = 'SilentlyContinue'
$origin = 'http://localhost:5500'
$paths = @(
  '/api/v1/health',
  '/api/v1/farms',
  '/api/v1/notifications',
  '/api/v1/weather/open-meteo/forecast?lat=12.5218&lon=76.8951',
  '/api/v1/iot/latest?lat=12.5218&lon=76.8951',
  '/api/v1/gee/status',
  '/api/v1/disease/history',
  '/api/v1/farms/farm-demo-1/boundary',
  '/api/v1/farms/farm-demo-1/overview',
  '/api/v1/farms/farm-demo-1/alerts',
  '/api/v1/recommendations/farm/farm-demo-1',
  '/api/v1/reports/farm/farm-demo-1'
)

foreach ($p in $paths) {
  $url = 'http://127.0.0.1:8000' + $p
  try {
    $resp = Invoke-WebRequest -Uri $url -Headers @{ Origin = $origin } -UseBasicParsing -TimeoutSec 40
    $acao = $resp.Headers['Access-Control-Allow-Origin']
    $body = $resp.Content
    if ($body.Length -gt 90) { $body = $body.Substring(0, 90) }
    Write-Output ("{0} | {1} | acao={2} | {3}" -f $resp.StatusCode, $p, $acao, $body)
  } catch {
    Write-Output ("ERR | {0} | {1}" -f $p, $_.Exception.Message)
  }
}
