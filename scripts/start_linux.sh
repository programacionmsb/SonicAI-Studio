#!/bin/bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo ""
echo "========================================"
echo "  SonicAI Studio"
echo "  AI Music Separation & Analysis Suite"
echo "========================================"
echo ""

# Crear carpetas necesarias
mkdir -p uploads outputs temp logs ai_models config

# Iniciar backend
echo "[1/2] Iniciando Backend (FastAPI - puerto 8000)..."
python3 -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload &
BACKEND_PID=$!

# Esperar arranque
sleep 3

# Iniciar frontend
echo "[2/2] Iniciando Frontend (Next.js - puerto 3000)..."
cd frontend && npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "========================================"
echo "  Servicios iniciados!"
echo "  Backend:  http://localhost:8000"
echo "  Frontend: http://localhost:3000"
echo "  API Docs: http://localhost:8000/docs"
echo ""
echo "  Presiona Ctrl+C para detener todo"
echo "========================================"
echo ""

# Manejar Ctrl+C
trap "echo ''; echo 'Deteniendo servicios...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

wait
