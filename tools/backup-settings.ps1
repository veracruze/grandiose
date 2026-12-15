<#
  Back up or restore the theme's settings.
    backup-settings.ps1 -ProfilePath "<profile folder>"            (back up)
    backup-settings.ps1 -ProfilePath "<profile folder>" -Restore   (Firefox must be closed)
#>
param(
  [Parameter(Mandatory = $true)][string]$ProfilePath,
  [string]$BackupDir = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'grandiose-backup'),
  [switch]$Restore
)
$ErrorActionPreference = 'Stop'

$prefs = Join-Path $ProfilePath 'prefs.js'
if (-not (Test-Path $prefs)) { throw "prefs.js not found in $ProfilePath" }
$saved = Join-Path $BackupDir 'settings.js'
$files = 'chrome/css/user-overrides.css', 'favicon-upgrader-cache.json', 'favicon-upgrader-overrides.json'
$pattern = '^user_pref\("(uc\.|extensions\.uc\.|sidebar\.|browser\.uidensity"|browser\.uiCustomization\.state"|ui\.highlight|ui\.systemUsesDarkTheme"|layout\.css\.prefers-color-scheme\.content-override"|userChromeJS\.scriptsDisabled")'

function Copy-ThemeFile([string]$From, [string]$To, [string]$Name) {
  $src = Join-Path $From $Name
  if (-not (Test-Path $src)) { return }
  $dst = Join-Path $To $Name
  New-Item -ItemType Directory -Force -Path (Split-Path $dst) | Out-Null
  Copy-Item $src $dst -Force
}

if ($Restore) {
  if (Get-Process firefox -ErrorAction SilentlyContinue) { throw 'Close Firefox first.' }
  if (-not (Test-Path $saved)) { throw "No backup found in $BackupDir" }
  Copy-Item $prefs "$prefs.before-restore" -Force
  # Firefox uses the last line for each preference, so appending restores it
  [IO.File]::AppendAllLines($prefs, [string[]][IO.File]::ReadAllLines($saved))
  foreach ($f in $files) { Copy-ThemeFile $BackupDir $ProfilePath $f }
  Write-Host "Restored from $BackupDir"
}
else {
  New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
  [IO.File]::WriteAllLines($saved, [string[]]@([IO.File]::ReadAllLines($prefs) | Where-Object { $_ -match $pattern }))
  foreach ($f in $files) { Copy-ThemeFile $ProfilePath $BackupDir $f }
  Write-Host "Saved to $BackupDir"
}
