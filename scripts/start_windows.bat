@echo off
chcp 65001 >nul
title SonicAI Studio

set ROOT=%~dp0..
cd /d "%ROOT%"

echo.
echo ========================================
echo   SonicAI Studio
echo   AI Music Separation & Analysis Suite
echo ========================================
echo.
echo Iniciando servicios...
echo.

:: Crear carpetas si no existen
if not exist "uploads"    mkdir uploads
if not exist "outputs"    mkdir outputs
if not exist "temp"       mkdir temp
if not exist "logs"       mkdir logs
if not exist "ai_models"  mkdir ai_models
if not exist "config"     mkdir config

:: Iniciar backend en nueva ventana
echo [1/2] Iniciando Backend (FastAPI)...
start "SonicAI Backend" cmd /k "cd /d "%ROOT%" && python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload"

:: Esperar a que el backend arranque
timeout /t 3 /nobreak >nul

:: Iniciar frontend en nueva ventana
echo [2/2] Iniciando Frontend (Next.js)...
start "SonicAI Frontend" cmd /k "cd /d "%ROOT%\frontend" && npm run dev"

echo.
echo ========================================
echo   Servicios iniciados!
echo.
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:3000
echo   API Docs: http://localhost:8000/docs
echo ========================================
echo.

:: Esperar y abrir el navegador
timeout /t 5 /nobreak >nul
start "" "http://localhost:3000"

pause
