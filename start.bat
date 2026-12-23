@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title My Singing Band
echo.
echo   ===  MY SINGING BAND  ===
echo.

rem ------------------------------------------------------------ Python 3.11
call :find_python
if not defined PY (
  echo Python 3.11 not found - installing it, one time. Your other Python versions stay as they are.
  call :install_python
  call :find_python
)
if not defined PY (
  echo.
  echo Couldn't install Python 3.11 automatically.
  echo Install it from https://www.python.org/downloads/release/python-3119/ and run this again.
  pause & exit /b 1
)
echo Using %PY%

rem ------------------------------------------------------------ app environment
if exist .venv\Scripts\python.exe (
  .venv\Scripts\python.exe -c "import sys; sys.exit(0 if (3,10)<=sys.version_info[:2]<=(3,12) else 1)" >nul 2>nul || (
    echo The app environment was built with an unsupported Python - rebuilding it...
    rmdir /s /q .venv
  )
)
if not exist .venv\Scripts\python.exe (
  echo Creating the app environment...
  %PY% -m venv .venv || (pause & exit /b 1)
)
set "VPY=.venv\Scripts\python.exe"

if not exist .venv\core.ok (
  echo Installing the app...
  "%VPY%" -m pip install --upgrade pip
  "%VPY%" -m pip install fastapi uvicorn python-multipart soundfile numpy && echo ok> .venv\core.ok
)
if not exist .venv\core.ok (
  echo.
  echo Installing the app failed - see the error above.
  pause & exit /b 1
)

if not exist .venv\splitter.ok (
  echo Installing the song splitter - a few GB, one time, grab a snack...
  where nvidia-smi >nul 2>nul && (
    echo NVIDIA card found - installing the GPU build of PyTorch...
    "%VPY%" -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124
  )
  "%VPY%" -m pip install "audio-separator[gpu]" && echo ok> .venv\splitter.ok
)
if not exist .venv\splitter.ok (
  echo.
  echo The song splitter didn't install - see the error above.
  echo The app still works with the demo song and stems you already have.
  echo.
)

rem ------------------------------------------------------------ ffmpeg
call :find_ffmpeg
if not defined FF (
  where winget >nul 2>nul && (
    echo Installing ffmpeg, one time...
    winget install -e --id Gyan.FFmpeg --silent --accept-package-agreements --accept-source-agreements
  )
  call :find_ffmpeg
)
if not defined FF echo NOTE: ffmpeg couldn't be installed automatically. WAV and FLAC songs still split; MP3s may not.

echo.
"%VPY%" server.py
pause
exit /b


rem ============================================================ helpers
:find_python
set "PY="
for %%V in (3.11 3.12 3.10) do if not defined PY (
  py -%%V -c "pass" >nul 2>nul && set "PY=py -%%V"
)
if not defined PY for %%P in (
  "%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
  "%ProgramFiles%\Python311\python.exe"
  "%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
  "%ProgramFiles%\Python312\python.exe"
) do if not defined PY if exist %%P set PY=%%P
exit /b

:install_python
where winget >nul 2>nul && (
  winget install -e --id Python.Python.3.11 --scope user --silent --accept-package-agreements --accept-source-agreements
)
call :find_python
if defined PY exit /b
echo Downloading Python 3.11 from python.org...
curl -L -o "%TEMP%\python-3.11.9-amd64.exe" https://www.python.org/ftp/python/3.11.9/python-3.11.9-amd64.exe
if exist "%TEMP%\python-3.11.9-amd64.exe" (
  echo Installing Python 3.11 quietly...
  "%TEMP%\python-3.11.9-amd64.exe" /quiet InstallAllUsers=0 PrependPath=0 Include_launcher=1 Include_test=0
)
exit /b

:find_ffmpeg
set "FF="
where ffmpeg >nul 2>nul && set "FF=1"
if defined FF exit /b
if exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe" (
  set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"
  set "FF=1"
  exit /b
)
for /d %%D in ("%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*") do (
  for /d %%E in ("%%D\ffmpeg-*") do (
    if exist "%%E\bin\ffmpeg.exe" (
      set "PATH=%%E\bin;%PATH%"
      set "FF=1"
    )
  )
)
exit /b
