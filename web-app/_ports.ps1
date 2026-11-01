$ErrorActionPreference = 'SilentlyContinue'
Write-Output '--- listeners on 8000 / 5500 / 5600 ---'
foreach ($port in 8000, 5500, 5600) {
  $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($conn) {
    $procId = $conn.OwningProcess
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$procId"
    Write-Output ("port {0} | pid {1} | {2}" -f $port, $procId, $proc.CommandLine)
  } else {
    Write-Output ("port {0} | not listening" -f $port)
  }
}
Write-Output '--- python processes ---'
Get-CimInstance Win32_Process -Filter "Name='python.exe'" | ForEach-Object {
  Write-Output ($_.ProcessId.ToString() + ' | ' + $_.CommandLine)
}
