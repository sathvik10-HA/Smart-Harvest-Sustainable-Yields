param(
  [string]$Keys = 'settings'
)

$ErrorActionPreference = 'SilentlyContinue'
$chrome  = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$root    = 'c:\Users\sathv\OneDrive\Desktop\Smart harvest\web-app'
$outDir  = Join-Path $root '.smoke-dom'
$profile = Join-Path $root '.smoke-profile'
New-Item -ItemType Directory -Force -Path $outDir  | Out-Null
New-Item -ItemType Directory -Force -Path $profile | Out-Null

$routes = [ordered]@{
  home      = 'http://127.0.0.1:5500/'
  dashboard = 'http://127.0.0.1:5500/dashboard'
  fieldmap  = 'http://127.0.0.1:5500/field-map'
  disease   = 'http://127.0.0.1:5500/disease'
  sensors   = 'http://127.0.0.1:5500/sensors'
  weather   = 'http://127.0.0.1:5500/weather'
  recs      = 'http://127.0.0.1:5500/recommendations'
  alerts    = 'http://127.0.0.1:5500/alerts'
  digest    = 'http://127.0.0.1:5500/digest'
  settings  = 'http://127.0.0.1:5500/settings'
}

foreach ($k in ($Keys -split ',')) {
  $k = $k.Trim()
  if (-not $routes.Contains($k)) { Write-Output ("{0} | UNKNOWN KEY" -f $k); continue }
  $html = Join-Path $outDir ($k + '.html')
  $errf = Join-Path $outDir ($k + '.err.txt')
  if (Test-Path $html) { Remove-Item $html -Force }
  $flags = @(
    '--headless=new'
    '--disable-gpu'
    '--no-sandbox'
    '--no-crash-events'
    '--disable-breakpad'
    '--no-first-run'
    ('--user-data-dir="' + $profile + '"')
    '--window-size=1440,900'
    '--virtual-time-budget=45000'
    '--dump-dom'
    $routes[$k]
  )
  Start-Process -FilePath $chrome -ArgumentList $flags -NoNewWindow -Wait `
    -RedirectStandardOutput $html -RedirectStandardError $errf
  $size = (Get-Item $html).Length
  Write-Output ("{0} | {1} bytes" -f $k, $size)
}
Write-Output 'DONE'
