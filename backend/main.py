from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from backend.config.settings import settings
from backend.database.database import init_db
from backend.utils.logger import setup_logger
from backend.api.routes import health, audio, separation, ws, analysis, processing, export, history, settings_route


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logger(settings.LOGS_DIR)
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    await init_db()
    logger.info("Database initialized")
    yield
    logger.info("Shutting down SonicAI Studio")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI Music Separation & Analysis Suite",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/v1")
app.include_router(audio.router, prefix="/api/v1")
app.include_router(separation.router, prefix="/api/v1")
app.include_router(analysis.router, prefix="/api/v1")
app.include_router(processing.router, prefix="/api/v1")
app.include_router(export.router, prefix="/api/v1")
app.include_router(history.router, prefix="/api/v1")
app.include_router(settings_route.router, prefix="/api/v1")
app.include_router(ws.router)


@app.get("/")
async def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "status": "running",
    }
