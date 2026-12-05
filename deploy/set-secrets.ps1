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

Write-Host 'GooDoo settings for https://goodoo.tv  (empty = keep current value)' -ForegroundColor Cyan
$vals = [ordered]@{
  LINE_CHANNEL_ID        = Read-Plain  'LINE Channel ID'
  LINE_CHANNEL_SECRET    = Read-Hidden 'LINE Channel secret (hidden)'
  THAIBULKSMS_API_KEY    = Read-Plain  'ThaiBulkSMS App Key'
  THAIBULKSMS_API_SECRET = Read-Hidden 'ThaiBulkSMS App Secret (hidden)'
}
$payload = ($vals.GetEnumerator() | Where-Object { $_.Value } | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join "`n"
if (-not $payload) { Write-Host 'Nothing entered - no changes.'; exit 0 }

$ssh = @('-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15')
scp @ssh -q 'deploy\apply-settings.ps1' "${HostAlias}:C:/goodoo/apply-settings.ps1"
$payload | ssh @ssh $HostAlias 'powershell -NoProfile -ExecutionPolicy Bypass -File C:\goodoo\apply-settings.ps1'
$payload = $null; $vals = $null

Start-Sleep -Seconds 4
$cfg = (Invoke-WebRequest 'https://goodoo.tv/api/config' -UseBasicParsing).Content | ConvertFrom-Json
if ($cfg.lineConfigured) { Write-Host 'LINE login is configured. Open https://goodoo.tv/app to sign in.' -ForegroundColor Green }
else { Write-Host 'LINE login still not configured - check the Channel ID / secret.' -ForegroundColor Yellow }
