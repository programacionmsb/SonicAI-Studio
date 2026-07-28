from pathlib import Path
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from loguru import logger

from backend.config.settings import settings
from backend.database.database import get_db
from backend.models.schemas import (
    AnalysisStartRequest,
    AnalysisStartResponse,
    AnalysisResultResponse,
)
from backend.services import audio_service, analysis_service

router = APIRouter(prefix="/analysis", tags=["analysis"])


def _resolve_source(
    body: AnalysisStartRequest,
) -> tuple[Path, str, Optional[int]]:
    """Resuelve el path del audio a analizar y su etiqueta de display."""
    if body.audio_file_id is not None and body.separation_job_id is None:
        # Archivo original — se valida en el endpoint
        return None, "", body.audio_file_id  # type: ignore

    if body.separation_job_id and body.stem:
        stem_path = settings.OUTPUT_DIR / body.separation_job_id / f"{body.stem}.wav"
        if not stem_path.exists():
            raise ValueError(f"Pista '{body.stem}' no encontrada para el job {body.separation_job_id}")
        label = body.source_label or body.stem.capitalize()
        return stem_path, label, None

    raise ValueError("Debes proporcionar audio_file_id o separation_job_id+stem")


@router.post("/start", response_model=AnalysisStartResponse)
async def start_analysis(
    body: AnalysisStartRequest,
    db: AsyncSession = Depends(get_db),
):
    audio_file_id: Optional[int] = None

    if body.separation_job_id and body.stem:
        # Analizar pista separada
        stem_path = settings.OUTPUT_DIR / body.separation_job_id / f"{body.stem}.wav"
        if not stem_path.exists():
            raise HTTPException(status_code=404, detail=f"Pista '{body.stem}' no encontrada")
        source_path = stem_path
        source_label = body.source_label or body.stem.capitalize()

    elif body.audio_file_id is not None:
        # Analizar archivo original
        audio = await audio_service.get_audio_file(body.audio_file_id, db)
        if not audio:
            raise HTTPException(status_code=404, detail="Archivo de audio no encontrado")
        source_path = Path(audio.file_path)
        if not source_path.exists():
            raise HTTPException(status_code=404, detail="Archivo no encontrado en disco")
        source_label = body.source_label or audio.original_name
        audio_file_id = body.audio_file_id

    else:
        raise HTTPException(
            status_code=400,
            detail="Proporciona audio_file_id o separation_job_id+stem",
        )

    analysis_id = await analysis_service.start_analysis(
        source_path=source_path,
        source_label=source_label,
        audio_file_id=audio_file_id,
    )

    return AnalysisStartResponse(
        success=True,
        analysis_id=analysis_id,
        message=f"Análisis iniciado para: {source_label}",
    )


@router.get("/{analysis_id}", response_model=AnalysisResultResponse)
async def get_analysis(analysis_id: str):
    job = analysis_service.get_job(analysis_id)
    if not job:
        raise HTTPException(status_code=404, detail="Análisis no encontrado")

    return AnalysisResultResponse(
        analysis_id=job.analysis_id,
        status=job.status,
        progress=job.progress,
        message=job.message,
        source_label=job.source_label,
        key=job.key,
        notes=job.notes,
        chords=job.chords or [],
        error=job.error,
    )
