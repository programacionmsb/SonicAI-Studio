@echo off
chcp 65001 >nul
title SonicAI Studio - Instalación

echo.
echo ========================================
echo   SonicAI Studio - Instalación
echo ========================================
echo.

:: Verificar Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python no encontrado. Instala Python 3.10+ desde https://python.org
    pause
    exit /b 1
)
echo [OK] Python encontrado

:: Verificar Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js no encontrado. Instala Node.js 18+ desde https://nodejs.org
    pause
    exit /b 1
)
echo [OK] Node.js encontrado

:: Verificar FFmpeg
ffmpeg -version >nul 2>&1
if %errorlevel% neq 0 (
    echo [AVISO] FFmpeg no encontrado. Descarga desde https://ffmpeg.org y agrega al PATH
    echo         El procesamiento de audio puede no funcionar correctamente.
) else (
    echo [OK] FFmpeg encontrado
)

echo.
echo Instalando dependencias de Python...
cd /d "%~dp0.."
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] Falló la instalación de Python
    pause
    exit /b 1
)
echo [OK] Dependencias Python instaladas

echo.
echo Instalando dependencias de Node.js...
cd frontend
npm install
if %errorlevel% neq 0 (
    echo [ERROR] Falló npm install
    pause
    exit /b 1
)
echo [OK] Dependencias Node.js instaladas

echo.
echo ========================================
echo   Instalación completada!
echo   Ejecuta: scripts\start_windows.bat
echo ========================================
echo.
pause
