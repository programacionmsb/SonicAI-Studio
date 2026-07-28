from pathlib import Path
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from loguru import logger

from backend.config.settings import settings
from backend.database.database import get_db
from backend.database.models import SeparationJob
from backend.models.schemas import (
    SeparationStartRequest,
    SeparationJobResponse,
    SeparationStartResponse,
)
from backend.services import audio_service, separation_service
from backend.services.job_manager import job_manager

router = APIRouter(prefix="/separation", tags=["separation"])

AVAILABLE_MODELS = {
    "uvr_2stems":      {"stems": 2, "label": "UVR Kim Vocal 2 — rápido (2 pistas)"},
    "htdemucs_2stems": {"stems": 2, "label": "Voces + Instrumental (2 pistas)"},
    "htdemucs":        {"stems": 4, "label": "HT Demucs (4 pistas)"},
    "htdemucs_6s":     {"stems": 6, "label": "HT Demucs 6s (6 pistas)"},
    "htdemucs_ft":     {"stems": 4, "label": "HT Demucs Fine-tuned (4 pistas)"},
    "mdx_extra":       {"stems": 4, "label": "MDX Extra (4 pistas)"},
}


@router.get("/models")
async def list_models():
    return {"models": AVAILABLE_MODELS}


@router.post("/start", response_model=SeparationStartResponse)
async def start_separation(
    body: SeparationStartRequest,
    db: AsyncSession = Depends(get_db),
):
    audio = await audio_service.get_audio_file(body.audio_file_id, db)
    if not audio:
        raise HTTPException(status_code=404, detail="Archivo de audio no encontrado")

    audio_path = Path(audio.file_path)
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Archivo de audio no encontrado en disco")

    model = body.model or settings.DEMUCS_MODEL
    if model not in AVAILABLE_MODELS:
        raise HTTPException(
            status_code=400,
            detail=f"Modelo '{model}' no válido. Opciones: {list(AVAILABLE_MODELS.keys())}",
        )

    job_id = await separation_service.start_separation(
        audio_file_id=body.audio_file_id,
        audio_path=audio_path,
        model=model,
        use_gpu=body.use_gpu if body.use_gpu is not None else settings.USE_GPU,
    )

    return SeparationStartResponse(
        success=True,
        job_id=job_id,
        message=f"Separación iniciada con modelo {model}",
    )


@router.get("/{job_id}", response_model=SeparationJobResponse)
async def get_job_status(job_id: str):
    state = job_manager.get_job(job_id)
    if not state:
        raise HTTPException(status_code=404, detail="Job no encontrado")

    return SeparationJobResponse(
        job_id=state.job_id,
        status=state.status,
        progress=state.progress,
        message=state.message,
        tracks=state.tracks,
        error=state.error,
    )


@router.get("/{job_id}/tracks/{stem}/stream")
async def stream_stem(job_id: str, stem: str):
    stem_path = settings.OUTPUT_DIR / job_id / f"{stem}.wav"
    if not stem_path.exists():
        raise HTTPException(status_code=404, detail="Pista no encontrada")

    return FileResponse(
        path=stem_path,
        media_type="audio/wav",
        filename=f"{stem}.wav",
    )


@router.get("/{job_id}/tracks/{stem}/download")
async def download_stem(job_id: str, stem: str):
    stem_path = settings.OUTPUT_DIR / job_id / f"{stem}.wav"
    if not stem_path.exists():
        raise HTTPException(status_code=404, detail="Pista no encontrada")

    return FileResponse(
        path=stem_path,
        media_type="audio/wav",
        filename=f"{stem}.wav",
        headers={"Content-Disposition": f'attachment; filename="{stem}.wav"'},
    )
