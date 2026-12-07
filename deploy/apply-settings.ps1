# Runs ON the server (called by set-secrets.ps1). Reads KEY=VALUE lines from stdin,
# updates C:\goodoo\goodoo.env and restarts GooDoo. Prints key names only, never values.
param(
  [string]$EnvFile = 'C:\goodoo\goodoo.env',
  [string]$Service = 'goodoo-tv',
  [switch]$NoRestart
)
$ErrorActionPreference = 'Stop'
$allowed = @('LINE_CHANNEL_ID', 'LINE_CHANNEL_SECRET', 'THAIBULKSMS_API_KEY', 'THAIBULKSMS_API_SECRET',
             'ADMIN_LINE_IDS', 'SMS_SENDER', 'LINE_REQUEST_EMAIL', 'SMS_PROVIDER', 'REQUIRE_PHONE',
             'FB_PAGE_ID', 'FB_PAGE_TOKEN', 'GOODOO_AUTOMATION_TOKEN',
             'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET')

# A PowerShell pipe on the sending side may prepend a BOM; strip it so the first key isn't lost.
$incoming = [Console]::In.ReadToEnd().TrimStart([char]0xFEFF) -split "`r?`n" |
  ForEach-Object { $_.Trim([char]0xFEFF, ' ') } | Where-Object { $_ -match '^[A-Z_]+=' }
$lines = [System.Collections.Generic.List[string]]::new()
foreach ($l in (Get-Content $EnvFile)) { $lines.Add($l) }

$updated = @()
foreach ($pair in $incoming) {
  $key, $value = $pair -split '=', 2
  if ($allowed -notcontains $key) { Write-Host "skipped unknown key $key"; continue }
  $idx = -1
  for ($i = 0; $i -lt $lines.Count; $i++) { if ($lines[$i] -match "^$key=") { $idx = $i; break } }
  if ($idx -ge 0) { $lines[$idx] = "$key=$value" } else { $lines.Add("$key=$value") }
  $updated += $key
}
Set-Content -Path $EnvFile -Value $lines -Encoding ascii   # keeps the file's existing ACL
Write-Host ('updated: ' + ($(if ($updated) { $updated -join ', ' } else { '(nothing)' })))
if (-not $NoRestart) { nssm restart $Service | Out-Null; Write-Host "restarted $Service" }
