$ErrorActionPreference = 'SilentlyContinue'
$out = 'c:\Users\sathv\OneDrive\Desktop\Smart harvest\web-app\.smoke-dom'

foreach ($entry in @(@('dev', 'http://127.0.0.1:5500/'), @('dev-settings', 'http://127.0.0.1:5500/settings'))) {
  $name = $entry[0]; $url = $entry[1]
  $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 60
  $html = $resp.Content
  $file = Join-Path $out ($name + '.raw.html')
  [System.IO.File]::WriteAllText($file, $html)
  $scripts = ([regex]::Matches($html, '<script')).Count
  $templates = ([regex]::Matches($html, '<template')).Count
  $commentSuspense = ([regex]::Matches($html, '<div hidden id="S:')).Count
  Write-Output ("{0} | status={1} | bytes={2} | scripts={3} | templates={4} | suspenseDivs={5}" -f $name, $resp.StatusCode, $html.Length, $scripts, $templates, $commentSuspense)
  $tailStart = [Math]::Max(0, $html.Length - 400)
  Write-Output ("TAIL: " + $html.Substring($tailStart))
  Write-Output '================='
}
