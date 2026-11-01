$ErrorActionPreference = 'Continue'
$chrome  = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$root    = 'c:\Users\sathv\OneDrive\Desktop\Smart harvest\web-app'
$outDir  = Join-Path $root '.smoke-dom'
$profile = Join-Path $root '.smoke-profile'
New-Item -ItemType Directory -Force -Path $outDir  | Out-Null
New-Item -ItemType Directory -Force -Path $profile | Out-Null

$flags = @(
  '--headless=new'
  '--disable-gpu'
  '--no-sandbox'
  '--no-crash-events'
  '--disable-breakpad'
  '--no-first-run'
  '--disable-dev-shm-usage'
  ('--user-data-dir="' + $profile + '"')
  '--virtual-time-budget=20000'
  '--dump-dom'
  'http://127.0.0.1:5500/settings'
)

Write-Output ('CHROME EXISTS: ' + (Test-Path $chrome))
$stdOutFile = Join-Path $outDir 'dbg-out.txt'
$stdErrFile = Join-Path $outDir 'dbg-err.txt'

Start-Process -FilePath $chrome -ArgumentList $flags -NoNewWindow -Wait `
  -RedirectStandardOutput $stdOutFile -RedirectStandardError $stdErrFile

Write-Output ('STDOUT BYTES: ' + (Get-Item $stdOutFile).Length)
Write-Output ('STDERR BYTES: ' + (Get-Item $stdErrFile).Length)
Write-Output '--- stderr head ---'
Get-Content $stdErrFile -TotalCount 25 | ForEach-Object { Write-Output $_ }
Write-Output '--- stdout head ---'
$raw = Get-Content $stdOutFile -Raw
if ($raw) { Write-Output $raw.Substring(0, [Math]::Min(400, $raw.Length)) } else { Write-Output '(empty)' }
