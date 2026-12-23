# Installs the built installer on this PC, checks the app works, splits a song
# for real, then uninstalls. Made for GitHub Actions; it removes the app's data.
param([Parameter(Mandatory)][string]$Setup)
$ErrorActionPreference = "Stop"
$dir = "$env:LOCALAPPDATA\Programs\My Singing Band"
$data = "$env:LOCALAPPDATA\MySingingBand"
$url = "http://localhost:8765"

function Step($m) { Write-Host "`n>> $m" }
function Health { try { Invoke-RestMethod "$url/api/health" -TimeoutSec 5 } catch { $null } }

Step "Installing"
$p = Start-Process $Setup "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /LOG=install.log" -Wait -PassThru
if ($p.ExitCode -ne 0) { Get-Content install.log -Tail 40; throw "Installer exit code $($p.ExitCode)" }
foreach ($f in "MySingingBand.exe", "app\server.py", "app\constraints.txt", "python\msvcp140.dll", "bin\ffmpeg.exe", "bin\ffmpeg-LICENSE.txt") {
    if (-not (Test-Path "$dir\$f")) { throw "Missing after install: $f" }
}

Step "First launch"
$env:MSB_NO_BROWSER = "1"
# only Windows itself on PATH, like a PC without Python, Go or ffmpeg
$env:PATH = "$env:SystemRoot\System32;$env:SystemRoot"
$t = Get-Date
$app = Start-Process "$dir\MySingingBand.exe" -PassThru -RedirectStandardOutput app.log -RedirectStandardError app.err.log
try {
    while (-not ($h = Health)) {
        if ($app.HasExited -or ((Get-Date) - $t).TotalSeconds -gt 90) { throw "The app didn't start" }
        Start-Sleep 1
    }
    Write-Host ("   open after {0:N0} s, setup: {1}" -f ((Get-Date) - $t).TotalSeconds, $h.setup)
    if ($h.setup -ne "installing") { throw "Expected the splitter to be installing" }
    foreach ($u in "/", "/app.js", "/vendor/SignalsmithStretch.mjs") { Invoke-WebRequest "$url$u" -UseBasicParsing | Out-Null }

    Step "Waiting for the splitter"
    while (($h = Health) -and $h.setup -eq "installing") {
        if (((Get-Date) - $t).TotalMinutes -gt 30) { throw "The splitter took too long" }
        Start-Sleep 5
    }
    Write-Host ("   {0} after {1:N1} min" -f $h.setup, ((Get-Date) - $t).TotalMinutes)
    if ($h.setup -ne "ready" -or -not $h.separator) { throw "The splitter didn't install" }

    Step "Splitting an MP3 with the real models"
    & "$dir\bin\ffmpeg.exe" -v error -y -f lavfi -i "sine=220:d=8" -f lavfi -i "anoisesrc=d=8:a=0.2" -filter_complex "[1]tremolo=f=4:d=0.9[n];[0][n]amix=2" -ar 44100 -ac 2 test.mp3
    $job = (& curl.exe -s -F "file=@test.mp3" -F "preset=best" "$url/api/split" | ConvertFrom-Json).job
    $last = ""; $t2 = Get-Date
    do {
        Start-Sleep 3
        $j = Invoke-RestMethod "$url/api/jobs/$job"
        if ($j.msg -ne $last) { Write-Host "   $($j.pct)% $($j.msg)"; $last = $j.msg }
        if (((Get-Date) - $t2).TotalMinutes -gt 25) { throw "The split took too long" }
    } until ($j.done)
    if ($j.error) { throw "Split failed: $($j.error)" }
    if ($j.song.stems.Count -lt 1) { throw "The split made no parts" }
    Write-Host "   parts: $($j.song.stems.key -join ', ')"
    foreach ($s in $j.song.stems) { Invoke-WebRequest "$url/stems/$($j.song.id)/$($s.file)" -UseBasicParsing | Out-Null }
} finally {
    Get-Process python, MySingingBand -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$dir*" } | Stop-Process -Force
    Start-Sleep 2
    Write-Host "`n---- app log"; Get-Content app.log, app.err.log -Tail 60
}

Step "Second launch goes straight in"
$app = Start-Process "$dir\MySingingBand.exe" -PassThru -RedirectStandardOutput app2.log -RedirectStandardError app2.err.log
$t = Get-Date
while (-not ($h = Health)) { if (((Get-Date) - $t).TotalSeconds -gt 90) { throw "Second launch failed" }; Start-Sleep 1 }
if ($h.setup -ne "ready") { throw "Second launch wants to install again" }
Get-Process python, MySingingBand -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$dir*" } | Stop-Process -Force
Start-Sleep 2

Step "Uninstalling"
Start-Process "$dir\unins000.exe" "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART" -Wait
$t = Get-Date
while ((Test-Path "$dir\python") -and ((Get-Date) - $t).TotalSeconds -lt 120) { Start-Sleep 2 }
if (Test-Path "$dir\python") { throw "Uninstall left files behind" }
if (-not (Test-Path "$data\library")) { throw "Uninstall deleted the songs without asking" }
Remove-Item $data -Recurse -Force
Write-Host "`nAll good."
