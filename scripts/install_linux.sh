#!/bin/bash
set -e

echo ""
echo "========================================"
echo "  SonicAI Studio - Instalación (Linux)"
echo "========================================"
echo ""

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Verificar Python
if ! command -v python3 &>/dev/null; then
    echo "[ERROR] Python3 no encontrado. Instala con: sudo apt install python3 python3-pip"
    exit 1
fi
echo "[OK] Python3: $(python3 --version)"

# Verificar Node.js
if ! command -v node &>/dev/null; then
    echo "[ERROR] Node.js no encontrado. Instala desde https://nodejs.org"
    exit 1
fi
echo "[OK] Node.js: $(node --version)"

# Verificar FFmpeg (opcional: si no está en el PATH, se obtiene vía imageio-ffmpeg)
if ! command -v ffmpeg &>/dev/null; then
    echo "[INFO] FFmpeg no está en el PATH. Se instalará automáticamente en tools/bin"
    echo "       a partir del paquete imageio-ffmpeg incluido en requirements.txt"
else
    echo "[OK] FFmpeg: $(ffmpeg -version 2>&1 | head -1)"
fi

echo ""
echo "Instalando dependencias Python..."
pip3 install -r requirements.txt
echo "[OK] Dependencias Python instaladas"

echo ""
echo "Instalando dependencias Node.js..."
cd frontend
npm install
cd ..
echo "[OK] Dependencias Node.js instaladas"

echo ""
echo "========================================"
echo "  Instalación completada!"
echo "  Ejecuta: bash scripts/start_linux.sh"
echo "========================================"
echo ""
