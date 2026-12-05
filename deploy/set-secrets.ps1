# Run this YOURSELF on your PC:   powershell -File deploy\set-secrets.ps1
# It asks for the LINE / ThaiBulkSMS values (secrets are typed hidden), sends them over SSH
# into C:\goodoo\goodoo.env on the server and restarts GooDoo. Values never touch the repo.
# Leave a prompt empty to keep the value already on the server.
param([string]$HostAlias = 'pss-prod')
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Read-Plain([string]$label) { (Read-Host $label).Trim() }
function Read-Hidden([string]$label) {
  $s = Read-Host $label -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b)).Trim() }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

# Re-ask until the value is empty (= keep) or matches the expected format.
function Read-Checked([string]$label, [string]$pattern, [string]$hint, [switch]$Hidden) {
  while ($true) {
    $v = if ($Hidden) { Read-Hidden $label } else { Read-Plain $label }
    if ($Hidden) {
      if ($v) { Write-Host "  received $($v.Length) characters" -ForegroundColor DarkGray }
      else { Write-Host '  (nothing entered - keeping the current value on the server)' -ForegroundColor DarkGray }
    }
    if (-not $v -or $v -match $pattern) { return $v }
    Write-Host "  ! $hint (got $($v.Length) characters). Try again, or press Enter to keep the current value." -ForegroundColor Yellow
  }
}

Write-Host 'GooDoo settings for https://goodoo.tv  (empty = keep current value)' -ForegroundColor Cyan
Write-Host 'LINE Developers > your LINE Login channel > Basic settings:' -ForegroundColor DarkGray
Write-Host '  Channel ID = digits only (e.g. 2001234567); Channel secret = 32 characters 0-9/a-f.' -ForegroundColor DarkGray
Write-Host '  ("Your user ID" starting with U is NOT either of them.)' -ForegroundColor DarkGray
$vals = [ordered]@{
  LINE_CHANNEL_ID        = Read-Checked 'LINE Channel ID' '^\d{8,12}$' 'Channel ID must be digits only'
  LINE_CHANNEL_SECRET    = Read-Checked 'LINE Channel secret (hidden)' '^[0-9a-fA-F]{32}$' 'Channel secret must be exactly 32 characters (0-9, a-f)' -Hidden
  THAIBULKSMS_API_KEY    = Read-Plain  'ThaiBulkSMS App Key'
  THAIBULKSMS_API_SECRET = Read-Hidden 'ThaiBulkSMS App Secret (hidden)'
}
$payload = ($vals.GetEnumerator() | Where-Object { $_.Value } | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join "`n"
if (-not $payload) { Write-Host 'Nothing entered - no changes.'; exit 0 }

$ssh = @('-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15')
scp @ssh -q 'deploy\apply-settings.ps1' "${HostAlias}:C:/goodoo/apply-settings.ps1"
$payload | ssh @ssh $HostAlias 'powershell -NoProfile -ExecutionPolicy Bypass -File C:\goodoo\apply-settings.ps1'
$payload = $null; $vals = $null

# Format check on the server (prints only verdicts, never the values)
scp @ssh -q 'deploy\line-probe.mjs' "${HostAlias}:C:/goodoo/line-probe.mjs"
ssh @ssh $HostAlias 'node --env-file=C:\goodoo\goodoo.env C:\goodoo\line-probe.mjs'

Start-Sleep -Seconds 4
$cfg = (Invoke-WebRequest 'https://goodoo.tv/api/config' -UseBasicParsing).Content | ConvertFrom-Json
if ($cfg.lineConfigured) { Write-Host 'LINE login is configured. Open https://goodoo.tv/app to sign in.' -ForegroundColor Green }
else { Write-Host 'LINE login still not configured - check the Channel ID / secret.' -ForegroundColor Yellow }
