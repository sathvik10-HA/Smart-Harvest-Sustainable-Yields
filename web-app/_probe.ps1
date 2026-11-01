param(
  [string]$Keys = 'home,settings',
  [int]$Wait = 18000,
  [string]$Base = 'http://127.0.0.1:5600'
)
$ErrorActionPreference = 'SilentlyContinue'
Set-Location 'c:\Users\sathv\OneDrive\Desktop\Smart harvest\web-app'
$env:APP_BASE = $Base
node _cdp.mjs $Keys $Wait
