# Creates the Google Play upload key for GooDoo and the keystore.properties Gradle reads.
# Run it yourself in a terminal (it asks for a password; nothing is printed or committed):
#   powershell -ExecutionPolicy Bypass -File androidauto\make-upload-key.ps1
#
# Keep the .jks file and the password safe (e.g. a password manager + a backup copy).
# Google Play App Signing holds the real app-signing key; if this upload key is ever lost,
# you can ask Play Console support to reset it.

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$keyDir = Join-Path $env:USERPROFILE ".goodoo"
$keyFile = Join-Path $keyDir "goodoo-upload.jks"
$props = Join-Path $here "keystore.properties"
$alias = "goodoo-upload"

if (Test-Path $keyFile) { throw "Key already exists: $keyFile (delete it first only if you are sure)" }

$keytool = Join-Path $env:JAVA_HOME "bin\keytool.exe"
if (-not (Test-Path $keytool)) {
    $studio = "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe"
    if (Test-Path $studio) { $keytool = $studio } else { $keytool = "keytool" }
}

$p1 = Read-Host "Choose a password for the upload key (at least 8 characters)" -AsSecureString
$p2 = Read-Host "Type it again" -AsSecureString
$plain1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p1))
$plain2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p2))
if ($plain1 -ne $plain2) { throw "Passwords do not match" }
if ($plain1.Length -lt 8) { throw "Password must be at least 8 characters" }

New-Item -ItemType Directory -Force $keyDir | Out-Null
& $keytool -genkeypair -v -keystore $keyFile -alias $alias -keyalg RSA -keysize 4096 -validity 10000 `
    -storepass $plain1 -keypass $plain1 -dname "CN=GooDoo, O=GooDoo, C=TH" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "keytool failed" }

# Gradle reads this file (git-ignored). Forward slashes keep the path valid in a .properties file.
@"
storeFile=$($keyFile.Replace('\','/'))
storePassword=$plain1
keyAlias=$alias
keyPassword=$plain1
"@ | Set-Content -Path $props -Encoding ascii

Write-Host "Upload key created: $keyFile"
Write-Host "Gradle settings written: $props (not committed)"
Write-Host "Back up the .jks file and the password now."
