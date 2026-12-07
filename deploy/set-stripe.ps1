# Run this YOURSELF on the team PC:   powershell -ExecutionPolicy Bypass -File deploy\set-stripe.ps1
# Asks for the Stripe secret key and the webhook signing secret (typed hidden), sends them over SSH
# into C:\goodoo\goodoo.env on the server, and restarts GooDoo. Values never touch the repo.
# Leave a prompt empty to keep the value already on the server.
#
# Before running, in the Stripe Dashboard (https://dashboard.stripe.com):
#   1. Developers > API keys: create a restricted key (rk_live_...) with
#      "Checkout Sessions: Write" only, or use the secret key (sk_live_...).
#   2. Developers > Webhooks > Add endpoint:
#        URL     https://goodoo.tv/api/stripe/webhook
#        Events  checkout.session.completed
#                checkout.session.async_payment_succeeded
#                checkout.session.async_payment_failed
#                checkout.session.expired
#      then reveal its "Signing secret" (whsec_...).
#   3. Settings > Payment methods: turn on Cards and PromptPay.
# Test first with rk_test_/sk_test_ keys + a test-mode webhook if you like; test donations are
# marked "ทดสอบ" in admin and never give the supporter badge.
param([string]$HostAlias = 'pss-prod')
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Read-Hidden([string]$label) {
  $s = Read-Host $label -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b)).Trim() }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

Write-Host 'Stripe for GooDoo donations (empty = keep current value)' -ForegroundColor Cyan
$key = Read-Hidden 'Stripe secret or restricted key, sk_... / rk_... (hidden)'
if ($key -and $key -notmatch '^(sk|rk)_(live|test)_[A-Za-z0-9]+$') { throw 'That does not look like a Stripe sk_/rk_ key' }
if ($key) { Write-Host ("  received a {0} key" -f $(if ($key -match '_test_') { 'TEST' } else { 'LIVE' })) -ForegroundColor DarkGray }
$whsec = Read-Hidden 'Webhook signing secret, whsec_... (hidden)'
if ($whsec -and $whsec -notmatch '^whsec_[A-Za-z0-9]+$') { throw 'The webhook signing secret starts with whsec_' }

$vals = [ordered]@{ STRIPE_SECRET_KEY = $key; STRIPE_WEBHOOK_SECRET = $whsec }
$payload = ($vals.GetEnumerator() | Where-Object { $_.Value } | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join "`n"
if (-not $payload) { Write-Host 'Nothing entered - no changes.'; exit 0 }

$OutputEncoding = New-Object Text.UTF8Encoding($false)   # no BOM on the pipe to ssh
$ssh = @('-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15')
scp @ssh -q 'deploy\apply-settings.ps1' "${HostAlias}:C:/goodoo/apply-settings.ps1"
$payload | ssh @ssh $HostAlias 'powershell -NoProfile -ExecutionPolicy Bypass -File C:\goodoo\apply-settings.ps1'
$payload = $null; $vals = $null; $key = $null; $whsec = $null

Start-Sleep -Seconds 4
$d = Invoke-RestMethod 'https://goodoo.tv/api/donate'
if ($d.stripe) { Write-Host "OK - Stripe donate button is live (minimum $($d.stripe.min) baht)." -ForegroundColor Green }
else { Write-Host 'Stripe is not showing yet: both values must be set, and the switch in admin > ตั้งค่าระบบ must be on.' -ForegroundColor Yellow }
