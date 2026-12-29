@echo off
setlocal
title InterviewX AI Launcher
echo Starting InterviewX AI Code Sandbox (8090), Backend (8000), and Frontend (5173)...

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
powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(20); while((Get-Date) -lt $deadline){ try { $r=Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -eq 200){ exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }; exit 1"
if errorlevel 1 (
    echo Frontend did not respond within 20s. Check the "InterviewX Frontend" terminal window for errors.
) else (
    start "" "http://localhost:5173"
    echo InterviewX AI is opening in your browser at http://localhost:5173
)
endlocal
