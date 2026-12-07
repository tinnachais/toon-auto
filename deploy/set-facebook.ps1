# Run this YOURSELF on the team PC:   powershell -ExecutionPolicy Bypass -File deploy\set-facebook.ps1
# Asks for the Facebook Page ID and Page access token (typed hidden), sends them over SSH into
# C:\goodoo\goodoo.env on the server, and restarts GooDoo. Values never touch the repo.
# It also creates the automation key that lets Kitti (via Claude on this PC) add posts to
# admin → โพสต์ Facebook as "รออนุมัติ" (pending) only; it is saved to %USERPROFILE%\.goodoo.
# Leave a prompt empty to keep the value already on the server.
param([string]$HostAlias = 'pss-prod', [switch]$NewAutomationKey)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Read-Hidden([string]$label) {
  $s = Read-Host $label -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b)).Trim() }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

Write-Host 'Facebook Page for GooDoo auto-posting (empty = keep current value)' -ForegroundColor Cyan
Write-Host '  Page ID: digits, from Graph API Explorer (me/accounts) or the Page About > Page transparency.' -ForegroundColor DarkGray
$pageId = (Read-Host 'Facebook Page ID').Trim()
if ($pageId -and $pageId -notmatch '^\d{5,25}$') { throw 'Page ID must be digits only' }
$token = Read-Hidden 'Page access token (hidden)'
if ($token) { Write-Host "  received $($token.Length) characters" -ForegroundColor DarkGray }

$vals = [ordered]@{ FB_PAGE_ID = $pageId; FB_PAGE_TOKEN = $token }

# Automation key for Kitti -> pending posts. Created once (or again with -NewAutomationKey).
$keyDir = Join-Path $env:USERPROFILE '.goodoo'
$keyFile = Join-Path $keyDir 'goodoo-automation.key'
if ($NewAutomationKey -or -not (Test-Path $keyFile)) {
  $bytes = New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $auto = -join ($bytes | ForEach-Object { $_.ToString('x2') })
  New-Item -ItemType Directory -Force $keyDir | Out-Null
  Set-Content -Path $keyFile -Value $auto -Encoding ascii -NoNewline
  $vals['GOODOO_AUTOMATION_TOKEN'] = $auto
  Write-Host "  new automation key saved to $keyFile" -ForegroundColor DarkGray
}

$payload = ($vals.GetEnumerator() | Where-Object { $_.Value } | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join "`n"
if (-not $payload) { Write-Host 'Nothing entered - no changes.'; exit 0 }

$OutputEncoding = New-Object Text.UTF8Encoding($false)   # no BOM on the pipe to ssh
$ssh = @('-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15')
scp @ssh -q 'deploy\apply-settings.ps1' "${HostAlias}:C:/goodoo/apply-settings.ps1"
$payload | ssh @ssh $HostAlias 'powershell -NoProfile -ExecutionPolicy Bypass -File C:\goodoo\apply-settings.ps1'
$payload = $null; $vals = $null; $token = $null; $auto = $null

# Check on the server (prints the Page name only, never the token)
scp @ssh -q 'deploy\fb-probe.mjs' "${HostAlias}:C:/goodoo/fb-probe.mjs"
Start-Sleep -Seconds 4
ssh @ssh $HostAlias 'node --env-file=C:\goodoo\goodoo.env C:\goodoo\fb-probe.mjs'
