$ErrorActionPreference = 'SilentlyContinue'
$r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/v1/iot/latest?lat=12.5218&lon=76.8951' -UseBasicParsing -TimeoutSec 40
$json = $r.Content | ConvertFrom-Json
Write-Output '=== top-level keys ==='
$json.PSObject.Properties.Name | ForEach-Object { Write-Output $_ }
Write-Output '=== advisories ==='
$json.advisories | ForEach-Object { $_ | ConvertTo-Json -Compress }
Write-Output '=== history shape ==='
$h = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/v1/iot/history?lat=12.5218&lon=76.8951&hours=24' -UseBasicParsing -TimeoutSec 60
$hj = $h.Content | ConvertFrom-Json
Write-Output ('history top-level keys: ' + ($hj.PSObject.Properties.Name -join ', '))
if ($hj.readings) {
  Write-Output ('readings count: ' + $hj.readings.Count)
  Write-Output ('first reading keys: ' + ($hj.readings[0].PSObject.Properties.Name -join ', '))
  Write-Output ('first reading advisories:')
  $hj.readings[0].advisories | ForEach-Object { $_ | ConvertTo-Json -Compress }
}
