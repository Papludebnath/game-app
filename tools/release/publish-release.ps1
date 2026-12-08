# Creates a GitHub release for PC Lab and uploads its APK.
#
# The token comes from the existing git credential for github.com, so nothing is
# stored here. Run from the repo root:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/release/publish-release.ps1 `
#     -Version 1.0.5 -VersionCode 7 -Sha256 <hash> -NotesFile notes.txt
#
# The upload takes minutes on this network; run it in the background and watch
# the log instead of a foreground shell that times out at 120 s.

param(
  [Parameter(Mandatory = $true)][string]$Version,
  [Parameter(Mandatory = $true)][string]$Sha256,
  [Parameter(Mandatory = $true)][string]$NotesFile,
  [string]$Repo = 'Papludebnath/game-app',
  [string]$Api = 'https://api.github.com',
  [string]$Branch = 'master'
)

$ErrorActionPreference = 'Stop'
$tag = "v$Version"
$apk = "builds\pclen-$Version-arm64.apk"

# cmdlet form: piping into git makes it reject the missing protocol field.
$cred = @("protocol=https", "host=github.com", "", "") | git credential fill
$tok = ($cred | Select-String '^password=').Line -replace '^password=', ''
if (-not $tok) { throw 'No GitHub token from git credential fill.' }

$localHash = (Get-FileHash $apk -Algorithm SHA256).Hash
if ($localHash -ne $Sha256) { throw "APK hash changed: $localHash" }

$payload = @{
  tag_name         = $tag
  target_commitish = $Branch
  name             = "PC Lab $Version"
  body             = Get-Content $NotesFile -Raw
  draft            = $false
  prerelease       = $false
} | ConvertTo-Json
$payloadPath = Join-Path $env:TEMP "pclab-$tag-release.json"
# No BOM: Windows PowerShell 5.1's -Encoding UTF8 writes one and GitHub rejects it.
[System.IO.File]::WriteAllText($payloadPath, $payload, (New-Object System.Text.UTF8Encoding($false)))

$created = curl.exe -4 --http1.1 -sS -X POST `
  -H "Authorization: Bearer $tok" `
  -H 'Accept: application/vnd.github+json' `
  -H 'Content-Type: application/json' `
  --data-binary "@$payloadPath" `
  "$Api/repos/$Repo/releases"
$release = $created | ConvertFrom-Json
if (-not $release.id) { throw "Release creation failed: $created" }
Write-Output "release id=$($release.id) url=$($release.html_url)"

$uploadUrl = "https://uploads.github.com/repos/$Repo/releases/$($release.id)/assets?name=pclen-$Version-arm64.apk"
$uploaded = curl.exe -4 --http1.1 -sS --max-time 3000 --data-binary "@$apk" -X POST `
  -H "Authorization: Bearer $tok" `
  -H 'Accept: application/vnd.github+json' `
  -H 'Content-Type: application/vnd.android.package-archive' `
  $uploadUrl
$asset = $uploaded | ConvertFrom-Json
if (-not $asset.id) { throw "Asset upload failed: $uploaded" }
Write-Output "asset id=$($asset.id) size=$($asset.size) digest=$($asset.digest)"
Write-Output "browser_download_url=$($asset.browser_download_url)"
