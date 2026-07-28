@echo off
title SonicAI Studio - Descarga de modelos
set "ROOT=%~dp0.."
cd /d "%ROOT%"

echo.
echo  ============================================
echo    SonicAI Studio - Pre-descarga de modelos
echo  ============================================
echo.
echo  Se descargaran los modelos Demucs al cache local.
echo  Una vez descargados NO requieren internet.
echo.
echo  Modelos a descargar:
echo    htdemucs    - 4 pistas (recomendado)
echo    htdemucs_ft - 4 pistas fine-tuned vocals
echo    htdemucs_6s - 6 pistas (guitarra + piano)
echo    mdx_extra   - 4 pistas alta calidad
echo.
echo  Esto puede tardar 10-20 minutos segun tu conexion.
echo.
pause

python scripts\download_models.py

echo.
pause