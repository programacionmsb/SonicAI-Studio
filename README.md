# SonicAI Studio
**AI Music Separation & Analysis Suite**

Suite profesional de separación y análisis musical con inteligencia artificial. Funciona 100% de forma local — sin subida de archivos a servidores externos.

---

## Requisitos

| Herramienta | Versión mínima | Enlace |
|-------------|---------------|--------|
| Python      | 3.10+         | https://python.org |
| Node.js     | 18+           | https://nodejs.org |

### FFmpeg — no requiere instalación manual

El binario no se versiona en el repositorio (pesa ~84 MB). Se resuelve automáticamente
en tiempo de ejecución: si FFmpeg no está en el PATH, se copia a `tools/bin/` desde el
paquete `imageio-ffmpeg`, que ya viene en `requirements.txt`.

Si prefieres usar tu propia instalación, basta con tenerla en el PATH — tiene prioridad.
Sin FFmpeg, la app funciona igual salvo la exportación a MP3 (WAV y FLAC no lo necesitan)
y la separación con modelos UVR.

### GPU (opcional pero recomendado para Demucs)
- NVIDIA con CUDA 11.8+ para aceleración GPU

---

## Instalación

### Windows
```batch
# 1. Clona o descomprime el proyecto
# 2. Doble clic en:
scripts\install_windows.bat

# 3. Una vez instalado, para iniciar:
scripts\start_windows.bat
```

### Linux / macOS
```bash
# 1. Dar permisos de ejecución
chmod +x scripts/install_linux.sh scripts/start_linux.sh

# 2. Instalar
bash scripts/install_linux.sh

# 3. Iniciar
bash scripts/start_linux.sh
```

---

## Inicio manual

### Backend (FastAPI)
```bash
# Desde la raíz del proyecto
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

### Frontend (Next.js)
```bash
cd frontend
npm run dev
```

---

## URLs

| Servicio    | URL |
|-------------|-----|
| App         | http://localhost:3000 |
| API         | http://localhost:8000 |
| Docs (Swagger) | http://localhost:8000/docs |
| Health check   | http://localhost:8000/api/v1/health |

---

## Estructura del proyecto

```
SonicAI-Studio/
├── backend/
│   ├── api/routes/         # Endpoints FastAPI
│   ├── services/           # Lógica de negocio
│   ├── models/             # Schemas Pydantic
│   ├── database/           # SQLite + SQLAlchemy
│   ├── config/             # Configuración
│   ├── utils/              # Logger, file utils
│   └── main.py             # Entry point
├── frontend/
│   ├── app/                # Next.js App Router
│   ├── components/         # Componentes React
│   ├── store/              # Zustand state
│   └── utils/              # API client
├── scripts/                # Scripts de instalación e inicio
├── config/                 # Configuración JSON + DB SQLite
├── uploads/                # Archivos subidos (auto-creado)
├── outputs/                # Pistas procesadas (auto-creado)
├── temp/                   # Archivos temporales (auto-creado)
├── logs/                   # Logs de la aplicación (auto-creado)
└── ai_models/              # Modelos IA descargados (auto-creado)
```

---

## Formatos de audio soportados

MP3, WAV, FLAC, AAC, M4A, OGG · Tamaño máximo: 500 MB

---

## Fases de desarrollo

- [x] **Fase 1** — Estructura base, backend FastAPI, upload de audio, librería
- [ ] **Fase 2** — Separación con Demucs + WebSocket de progreso
- [ ] **Fase 3** — Reproductor profesional + WaveSurfer.js
- [ ] **Fase 4** — Análisis musical (tonalidad, notas, acordes)
- [ ] **Fase 5** — Pitch shift, time stretch, modo cantante
- [ ] **Fase 6** — Mixer profesional + exportación
- [ ] **Fase 7** — Historial, configuración, polish UI

---

## Seguridad

- Todo el procesamiento es local
- Los archivos nunca salen de tu computadora
- Limpieza automática de archivos temporales (cada 24 h)
- Sin telemetría ni tracking
