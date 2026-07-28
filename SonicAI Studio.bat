@echo off
setlocal enabledelayedexpansion
title SonicAI Studio
set "ROOT=%~dp0"
cd /d "%ROOT%"

cls
echo.
echo  ============================================
echo    SonicAI Studio
echo    AI Music Separation ^& Analysis Suite
echo  ============================================
echo.

:: Crear carpetas necesarias
for %%D in (uploads outputs temp logs ai_models config) do (
    if not exist "%%D" mkdir "%%D" >nul 2>&1
)

:: --- Verificar Python ---
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] Python no encontrado.
    echo  Instala Python 3.10+ desde https://python.org
    echo  Marca "Add Python to PATH" durante la instalacion.
    echo.
    pause
    exit /b 1
)

:: --- Verificar Node.js ---
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] Node.js no encontrado.
    echo  Instala Node.js 18+ desde https://nodejs.org
    echo.
    pause
    exit /b 1
)

:: --- Instalar dependencias Python si faltan ---
echo  Verificando dependencias Python...
python -c "import fastapi, uvicorn, sqlalchemy, loguru" >nul 2>&1
if %errorlevel% neq 0 (
    echo  Instalando dependencias Python ^(primera vez, puede tardar minutos^)...
    echo.
    pip install -r requirements.txt
    set PIP_ERR=!errorlevel!
    if !PIP_ERR! neq 0 (
        echo.
        echo  [ERROR] Fallo al instalar dependencias Python.
        pause
        exit /b 1
    )
    echo.
    echo  Dependencias Python instaladas.
    echo.
) else (
    echo  Python OK.
)

:: --- Instalar dependencias Node.js si faltan ---
echo  Verificando dependencias Node.js...
if not exist "%ROOT%frontend\node_modules\.bin\next.cmd" (
    echo  Instalando dependencias Node.js ^(primera vez^)...
    echo.
    cd /d "%ROOT%frontend"
    call npm install
    set NPM_ERR=!errorlevel!
    cd /d "%ROOT%"
    if !NPM_ERR! neq 0 (
        echo.
        echo  [ERROR] Fallo npm install.
        pause
        exit /b 1
    )
    echo.
    echo  Dependencias Node.js instaladas.
    echo.
) else (
    echo  Node.js OK.
)

echo.
echo  Iniciando servicios...
echo.

:: --- Arrancar Backend ---
echo  [1/2] Backend -> http://localhost:8000
start "SonicAI Backend" /d "%ROOT%" cmd /k "python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"
timeout /t 5 /nobreak >nul

:: --- Arrancar Frontend ---
echo  [2/2] Frontend -> http://localhost:3000
start "SonicAI Frontend" /d "%ROOT%frontend" cmd /k "npm run dev"

echo.
echo  Abriendo navegador en 15 segundos...
echo  ^(Next.js necesita ~15s para compilar la primera vez^)
echo.
timeout /t 15 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo  App en marcha.
echo  Para detenerla cierra las ventanas Backend y Frontend.
echo.
pause