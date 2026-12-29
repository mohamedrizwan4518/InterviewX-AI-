@echo off
setlocal EnableDelayedExpansion
title InterviewX AI Launcher

if not exist "%~dp0.env" (
    if exist "%~dp0.env.example" (
        echo Creating .env from .env.example...
        copy /Y "%~dp0.env.example" "%~dp0.env" >nul
    )
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed or not in PATH.
    echo Install Node.js 20+ from https://nodejs.org and re-run this script.
    pause
    exit /b 1
)

if not exist "%~dp0backend\.venv\Scripts\python.exe" (
    set "PY_CMD="
    python -c "import sys" >nul 2>&1 && set "PY_CMD=python"
    if not defined PY_CMD (
        py -3 -c "import sys" >nul 2>&1 && set "PY_CMD=py -3"
    )
    if not defined PY_CMD (
        echo [ERROR] Python 3.12+ is not installed or not in PATH.
        echo Install Python from https://www.python.org/downloads/ with "Add python.exe to PATH" checked.
        pause
        exit /b 1
    )
    echo First-time setup: creating Python virtual environment and installing backend packages...
    pushd "%~dp0backend"
    !PY_CMD! -m venv .venv
    if errorlevel 1 (
        echo [ERROR] Failed to create backend\.venv.
        popd
        pause
        exit /b 1
    )
    .venv\Scripts\python.exe -m pip install --upgrade pip
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    if errorlevel 1 (
        echo [ERROR] Backend dependency installation failed.
        popd
        pause
        exit /b 1
    )
    popd
)

if not exist "%~dp0frontend\node_modules" (
    echo First-time setup: installing frontend npm packages...
    pushd "%~dp0frontend"
    call npm install
    if errorlevel 1 (
        echo [ERROR] Frontend npm install failed.
        popd
        pause
        exit /b 1
    )
    popd
)

echo Starting InterviewX AI Code Sandbox ^(8090^), Backend ^(8000^), and Frontend ^(5173^)...

netstat -ano | findstr /R /C:":8090 .*LISTENING" >nul 2>&1
if errorlevel 1 (
    start "InterviewX Code Sandbox" cmd /k "cd /d "%~dp0infrastructure\sandbox" && "%~dp0backend\.venv\Scripts\python.exe" -m uvicorn runner:app --host 127.0.0.1 --port 8090"
    timeout /t 2 /nobreak >nul
) else (
    echo Code Sandbox already running on port 8090.
)

netstat -ano | findstr /R /C:":8000 .*LISTENING" >nul 2>&1
if errorlevel 1 (
    start "InterviewX Backend" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
    timeout /t 3 /nobreak >nul
) else (
    echo Backend already running on port 8000.
)

netstat -ano | findstr /R /C:":5173 .*LISTENING" >nul 2>&1
if errorlevel 1 (
    start "InterviewX Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
) else (
    echo Frontend already running on port 5173.
)

echo Waiting for frontend at http://localhost:5173 ...
powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(30); while((Get-Date) -lt $deadline){ try { $r=Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -eq 200){ exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }; exit 1"
if errorlevel 1 (
    echo Frontend did not respond within 30s. Check the "InterviewX Frontend" terminal window for errors.
    pause
) else (
    start "" "http://localhost:5173"
    echo InterviewX AI is opening in your browser at http://localhost:5173
)
endlocal
