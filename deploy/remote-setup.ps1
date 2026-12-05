# Runs ON the Windows server (called by deploy.ps1). Installs/updates GooDoo:
#   C:\goodoo\releases\<release>   unpacked code (+ node_modules)
#   C:\goodoo\app                  junction -> current release
#   C:\goodoo\data\goodoo.db       SQLite (persistent)
#   C:\goodoo\goodoo.env           settings & secrets (created once, never overwritten)
#   C:\goodoo\logs\                service logs
# Service: NSSM "goodoo-tv" -> node on 127.0.0.1:<Port>; IIS site goodoo.tv proxies to it.
param(
  [Parameter(Mandatory = $true)][string]$Release,
  [string]$Root = 'C:\goodoo',
  [int]$Port = 8095,
  [string]$Service = 'goodoo-tv',
  [string]$SiteDir = 'C:\Inetpub\vhosts\goodoo.tv\httpdocs'
)
$ErrorActionPreference = 'Stop'
$node = (Get-Command node).Source
$releases = Join-Path $Root 'releases'
$rel = Join-Path $releases $Release
$pkg = Join-Path $releases "$Release.tgz"
$current = Join-Path $Root 'app'
$envFile = Join-Path $Root 'goodoo.env'
foreach ($d in 'releases', 'data', 'logs') { New-Item -ItemType Directory -Force -Path (Join-Path $Root $d) | Out-Null }

Write-Host "[1/6] unpack $Release"
if (Test-Path $rel) { Remove-Item $rel -Recurse -Force }
New-Item -ItemType Directory -Path $rel | Out-Null
tar -xzf $pkg -C $rel
if ($LASTEXITCODE) { throw 'tar failed' }
Remove-Item $pkg

Write-Host '[2/6] npm ci'
Push-Location (Join-Path $rel 'server')
npm ci --omit=dev --no-audit --no-fund
if ($LASTEXITCODE) { Pop-Location; throw 'npm ci failed' }
Pop-Location

Write-Host '[3/6] settings file'
if (-not (Test-Path $envFile)) {
  $bytes = New-Object byte[] 48
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $jwt = ($bytes | ForEach-Object { $_.ToString('x2') }) -join ''
  @"
# GooDoo production settings. Edit, then:  nssm restart $Service
PORT=$Port
NODE_ENV=production
JWT_SECRET=$jwt
APP_BASE_URL=/
DB_PATH=C:/goodoo/data/goodoo.db

# LINE Login (LINE Developers Console > LINE Login channel). Callback URL to register:
#   https://goodoo.tv/auth/line/callback
LINE_CHANNEL_ID=
LINE_CHANNEL_SECRET=
LINE_CALLBACK_URL=https://goodoo.tv/auth/line/callback
LINE_REQUEST_EMAIL=

# Admin panel (/admin) uses its own accounts: first login admin / admin, then a new password is required.

# Mobile number + SMS OTP required before using the app
REQUIRE_PHONE=1
# thaibulksms-otp = ThaiBulkSMS OTP app (App Key / App Secret) - they send & check the code
SMS_PROVIDER=thaibulksms-otp
SMS_SENDER=GooDoo
THAIBULKSMS_API_KEY=
THAIBULKSMS_API_SECRET=

# Never enable DEV_LOGIN in production.
DEV_LOGIN=
"@ | Set-Content -Path $envFile -Encoding ascii
  icacls $envFile /inheritance:r /grant:r 'Administrators:F' 'SYSTEM:F' | Out-Null
  Write-Host "      created $envFile (fill in LINE + SMS values)"
} else { Write-Host '      kept existing settings' }

Write-Host '[4/6] switch release + service'
$svc = Get-Service $Service -ErrorAction SilentlyContinue
if ($svc -and $svc.Status -ne 'Stopped') { nssm stop $Service | Out-Null }
if (Test-Path $current) { cmd /c rmdir "$current" | Out-Null }
cmd /c mklink /J "$current" "$rel" | Out-Null
if (-not $svc) {
  nssm install $Service $node "--env-file=$envFile src\server.js" | Out-Null
  nssm set $Service AppDirectory (Join-Path $current 'server') | Out-Null
  nssm set $Service DisplayName 'GooDoo (goodoo.tv)' | Out-Null
  nssm set $Service Start SERVICE_AUTO_START | Out-Null
  nssm set $Service AppStdout (Join-Path $Root 'logs\out.log') | Out-Null
  nssm set $Service AppStderr (Join-Path $Root 'logs\err.log') | Out-Null
  nssm set $Service AppRotateFiles 1 | Out-Null
  nssm set $Service AppRotateBytes 5242880 | Out-Null
  Write-Host "      installed service $Service"
}
nssm start $Service | Out-Null

Write-Host '[5/6] health check'
$ok = $false
foreach ($i in 1..30) {
  Start-Sleep -Milliseconds 500
  try { if ((Invoke-WebRequest "http://127.0.0.1:$Port/healthz" -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200) { $ok = $true; break } } catch {}
}
if (-not $ok) { Get-Content (Join-Path $Root 'logs\err.log') -Tail 30 -ErrorAction SilentlyContinue; throw 'health check failed' }
Write-Host '      healthy'

Write-Host '[6/6] IIS proxy for goodoo.tv'
$wc = Join-Path $SiteDir 'web.config'
if ((Test-Path $wc) -and -not (Test-Path "$wc.plesk-backup")) { Copy-Item $wc "$wc.plesk-backup" }
if (-not ((Test-Path $wc) -and ((Get-Content $wc -Raw) -match 'goodoo-proxy'))) {
  @"
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <!-- goodoo-proxy: managed by deploy/remote-setup.ps1 (Plesk original saved as web.config.plesk-backup) -->
  <system.webServer>
    <rewrite>
      <rules>
        <clear />
        <rule name="acme-challenge" stopProcessing="true">
          <match url="^\.well-known/" />
          <action type="None" />
        </rule>
        <rule name="https-redirect" stopProcessing="true">
          <match url="(.*)" />
          <conditions><add input="{HTTPS}" pattern="off" /></conditions>
          <action type="Redirect" url="https://{HTTP_HOST}/{R:1}" redirectType="Permanent" />
        </rule>
        <rule name="goodoo-node" stopProcessing="true">
          <match url="(.*)" />
          <action type="Rewrite" url="http://127.0.0.1:$Port/{R:1}" />
        </rule>
      </rules>
    </rewrite>
    <httpErrors existingResponse="PassThrough" />
  </system.webServer>
  <system.web>
    <compilation tempDirectory="C:\Inetpub\vhosts\goodoo.tv\tmp" />
  </system.web>
</configuration>
"@ | Set-Content -Path $wc -Encoding utf8
  Write-Host '      web.config written'
} else { Write-Host '      web.config already set' }

# keep the 3 newest releases
Get-ChildItem $releases -Directory | Sort-Object CreationTime -Descending | Select-Object -Skip 3 |
  ForEach-Object { Remove-Item $_.FullName -Recurse -Force }
Write-Host "done: $Release"
