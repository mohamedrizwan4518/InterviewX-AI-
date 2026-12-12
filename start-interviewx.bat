@echo off
title InterviewX AI Launcher
echo Starting InterviewX AI Code Sandbox (8090), Backend (8000), and Frontend (5173)...
start "InterviewX Code Sandbox" cmd /k "cd /d "%~dp0infrastructure\sandbox" && "%~dp0backend\.venv\Scripts\python.exe" -m uvicorn runner:app --host 127.0.0.1 --port 8090"
timeout /t 2 /nobreak >nul
start "InterviewX Backend" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
timeout /t 3 /nobreak >nul
start "InterviewX Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"
echo InterviewX AI is opening in your browser at http://localhost:5173
