# Скачивает новую версию расширения с GitHub, если она новее установленной.
param([string]$Dir = $PSScriptRoot)
$ErrorActionPreference = 'Stop'
$base = 'https://raw.githubusercontent.com/LukaManstein/zayavka-ext/main/'
$files = 'content.js', 'background.js', 'update.ps1', 'update.vbs', 'install.bat', 'README.md', 'manifest.json'  # manifest последним
$log = Join-Path $Dir 'update.log'
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $wc = New-Object Net.WebClient
  $wc.Encoding = [Text.Encoding]::UTF8
  $remote = ($wc.DownloadString($base + 'manifest.json?t=' + [DateTime]::Now.Ticks) | ConvertFrom-Json).version
  $local = ([IO.File]::ReadAllText((Join-Path $Dir 'manifest.json')) | ConvertFrom-Json).version
  if ([version]$remote -le [version]$local) { exit 0 }
  $tmp = Join-Path $env:TEMP ('zayavka-ext-' + [guid]::NewGuid())
  New-Item -ItemType Directory $tmp | Out-Null
  foreach ($f in $files) { $wc.DownloadFile($base + $f + '?t=' + [DateTime]::Now.Ticks, (Join-Path $tmp $f)) }
  foreach ($f in $files) { Copy-Item (Join-Path $tmp $f) (Join-Path $Dir $f) -Force }
  Remove-Item $tmp -Recurse -Force
  Add-Content $log ("{0}  updated {1} -> {2}" -f (Get-Date), $local, $remote)
} catch {
  Add-Content $log ("{0}  error: {1}" -f (Get-Date), $_.Exception.Message)
}
