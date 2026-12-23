# Builds dist\MySingingBand-Setup-<version>.exe
#
#   Right-click > Run with PowerShell, or:  powershell -ExecutionPolicy Bypass -File installer\build.ps1
#
# It gathers everything the installer ships into installer\build (cached, so
# later builds are quick), then compiles the Inno Setup script.

param([string]$Version = "0.1.0")
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"   # makes Invoke-WebRequest much faster
Set-Location $PSScriptRoot
$build = Join-Path $PSScriptRoot "build"
New-Item -ItemType Directory -Force $build | Out-Null

function Step($m) { Write-Host "`n>> $m" -ForegroundColor Cyan }

# 1. launcher -----------------------------------------------------------------
Step "Launcher"
if (Get-Command go -ErrorAction SilentlyContinue) {
    Push-Location launcher
    go build -ldflags "-s -w" -o "$build\MySingingBand.exe" .
    Pop-Location
    Write-Host "   built with Go"
} elseif (Test-Path "$build\MySingingBand.exe") {
    Write-Host "   Go not found - using the prebuilt MySingingBand.exe"
} else { throw "Install Go (winget install GoLang.Go) or put a prebuilt MySingingBand.exe in installer\build" }

# 2. private Python 3.11 (embeddable) -----------------------------------------
Step "Python 3.11"
$py = "$build\python"
if (-not (Test-Path "$py\python.exe")) {
    $zip = "$build\python-embed.zip"
    Invoke-WebRequest "https://www.python.org/ftp/python/3.11.9/python-3.11.9-embed-amd64.zip" -OutFile $zip
    Expand-Archive $zip $py -Force
    Remove-Item $zip
}
# let it use site-packages, and find the app's own modules in ..\app
Set-Content "$py\python311._pth" "python311.zip`r`n.`r`n..\app`r`nimport site" -Encoding ascii
if (-not (Test-Path "$py\get-pip.py")) {
    Invoke-WebRequest "https://bootstrap.pypa.io/get-pip.py" -OutFile "$py\get-pip.py"
}
# never ship packages from a test run on this PC
foreach ($d in "Lib", "Scripts") { if (Test-Path "$py\$d") { Remove-Item "$py\$d" -Recurse -Force } }
Get-ChildItem $py -Filter *.ok | Remove-Item -Force

# 3. ffmpeg -------------------------------------------------------------------
Step "ffmpeg"
if (-not (Test-Path "$build\ffmpeg.exe")) {
    $zip = "$build\ffmpeg.zip"
    Invoke-WebRequest "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip" -OutFile $zip
    $tmp = "$build\ffmpeg-tmp"
    Expand-Archive $zip $tmp -Force
    Copy-Item (Get-ChildItem $tmp -Recurse -Filter ffmpeg.exe | Select-Object -First 1).FullName "$build\ffmpeg.exe"
    Remove-Item $zip, $tmp -Recurse -Force
}

# 4. Inno Setup ---------------------------------------------------------------
Step "Inno Setup"
$iscc = @(
    "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe",
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) {
    Write-Host "   installing Inno Setup..."
    winget install -e --id JRSoftware.InnoSetup --silent --accept-package-agreements --accept-source-agreements | Out-Host
    $iscc = @(
        "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe",
        "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
        "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $iscc) { throw "Couldn't find Inno Setup. Install it from https://jrsoftware.org/isdl.php and run this again." }
}

# 5. compile ------------------------------------------------------------------
Step "Building the installer"
& $iscc "/DAppVersion=$Version" "MySingingBand.iss"
if ($LASTEXITCODE -ne 0) { throw "Inno Setup failed" }

$out = Resolve-Path "..\dist\MySingingBand-Setup-$Version.exe"
Write-Host "`nDone: $out" -ForegroundColor Green
Write-Host ("Size: {0:N1} MB" -f ((Get-Item $out).Length / 1MB))
