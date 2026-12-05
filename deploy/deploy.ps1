# Deploy GooDoo (web app + landing + admin + API) to the Windows/IIS server over SSH.
# Usage (from the repo root or anywhere):   powershell -File deploy\deploy.ps1
# Requires an SSH host alias with key auth (default: pss-prod in ~/.ssh/config).
# Only COMMITTED code (git HEAD) is deployed.
param([string]$HostAlias = 'pss-prod')
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

if (git status --porcelain) { Write-Warning 'You have uncommitted changes - they will NOT be deployed (HEAD only).' }
$sha = (git rev-parse --short HEAD).Trim()
$release = "goodoo-$((Get-Date).ToString('yyyyMMdd-HHmmss'))-$sha"
$tgz = Join-Path $env:TEMP "$release.tgz"

Write-Host "packing $release"
git archive --format=tar.gz -o $tgz HEAD index.html manifest.webmanifest sw.js css js icons app promo download brand server
if ($LASTEXITCODE) { throw 'git archive failed' }

$ssh = @('-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15')
ssh @ssh $HostAlias 'New-Item -ItemType Directory -Force C:\goodoo\releases | Out-Null'
scp @ssh -q $tgz "${HostAlias}:C:/goodoo/releases/$release.tgz"
scp @ssh -q 'deploy\remote-setup.ps1' "${HostAlias}:C:/goodoo/remote-setup.ps1"
ssh @ssh $HostAlias "powershell -NoProfile -ExecutionPolicy Bypass -File C:\goodoo\remote-setup.ps1 -Release $release"
$code = $LASTEXITCODE
Remove-Item $tgz -ErrorAction SilentlyContinue
if ($code) { throw "remote setup failed ($code)" }
Write-Host "deployed $release -> https://goodoo.tv"
