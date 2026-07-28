from pathlib import Path
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from loguru import logger

from backend.config.settings import settings
from backend.database.database import get_db
from backend.models.schemas import (
    ProcessingStartRequest,
    ProcessingStartResponse,
    ProcessingJobResponse,
    SingerModeRequest,
    SingerModeResponse,
)
from backend.services import audio_service, processing_service
from backend.processors.audio_processor import recommend_transposition, VOICE_TYPES

router = APIRouter(prefix="/processing", tags=["processing"])


def _resolve_source(
    audio_file_id: Optional[int],
    separation_job_id: Optional[str],
    stem: Optional[str],
) -> Path:
    if separation_job_id and stem:
        p = settings.OUTPUT_DIR / separation_job_id / f"{stem}.wav"
        if not p.exists():
            raise HTTPException(404, detail=f"Pista '{stem}' no encontrada")
        return p
    raise ValueError("Fuente no válida")


@router.post("/start", response_model=ProcessingStartResponse)
async def start_processing(
    body: ProcessingStartRequest,
    db: AsyncSession = Depends(get_db),
):
    # Resolver fuente
    if body.separation_job_id and body.stem:
        source_path = settings.OUTPUT_DIR / body.separation_job_id / f"{body.stem}.wav"
        if not source_path.exists():
            raise HTTPException(404, detail=f"Pista '{body.stem}' no encontrada")
        source_label = body.source_label or body.stem.capitalize()
    elif body.audio_file_id is not None:
        audio = await audio_service.get_audio_file(body.audio_file_id, db)
        if not audio:
            raise HTTPException(404, detail="Archivo no encontrado")
        source_path = Path(audio.file_path)
        if not source_path.exists():
            raise HTTPException(404, detail="Archivo no encontrado en disco")
        source_label = body.source_label or audio.original_name
    else:
        raise HTTPException(400, detail="Proporciona audio_file_id o separation_job_id+stem")

    # Validar operación
    if body.operation == "pitch_shift":
        if body.semitones is None:
            raise HTTPException(400, detail="Se requiere 'semitones' para pitch_shift")
        if not (-24 <= body.semitones <= 24):
            raise HTTPException(400, detail="semitones debe estar entre -24 y 24")
    elif body.operation == "time_stretch":
        if body.rate is None:
            raise HTTPException(400, detail="Se requiere 'rate' para time_stretch")
        if not (0.1 <= body.rate <= 4.0):
            raise HTTPException(400, detail="rate debe estar entre 0.1 y 4.0")
    else:
        raise HTTPException(400, detail=f"Operación no válida: {body.operation}")

    job_id = await processing_service.start_processing(
        source_path=source_path,
        source_label=source_label,
        operation=body.operation,
        semitones=body.semitones,
        rate=body.rate,
    )

    return ProcessingStartResponse(success=True, job_id=job_id, message="Procesamiento iniciado")


@router.get("/{job_id}", response_model=ProcessingJobResponse)
async def get_job(job_id: str):
    state = processing_service.get_job(job_id)
    if not state:
        raise HTTPException(404, detail="Job no encontrado")
    return ProcessingJobResponse(
        job_id=state.job_id,
        operation=state.operation,
        source_label=state.source_label,
        status=state.status,
        progress=state.progress,
        message=state.message,
        result_path=state.result_path,
        error=state.error,
    )


@router.get("/{job_id}/stream")
async def stream_result(job_id: str):
    state = processing_service.get_job(job_id)
    if not state or state.status != "done" or not state.result_path:
        raise HTTPException(404, detail="Resultado no disponible")
    p = Path(state.result_path)
    if not p.exists():
        raise HTTPException(404, detail="Archivo de resultado no encontrado")
    return FileResponse(path=p, media_type="audio/wav", filename="result.wav")


@router.get("/{job_id}/download")
async def download_result(job_id: str):
    state = processing_service.get_job(job_id)
    if not state or state.status != "done" or not state.result_path:
        raise HTTPException(404, detail="Resultado no disponible")
    p = Path(state.result_path)
    if not p.exists():
        raise HTTPException(404, detail="Archivo de resultado no encontrado")
    fname = f"{state.source_label}_{state.operation}.wav"
    return FileResponse(
        path=p, media_type="audio/wav", filename=fname,
        headers={"Content-Disposition": f'attachment; filename="{fname}"'},
    )


@router.post("/singer-mode", response_model=SingerModeResponse)
async def singer_mode(body: SingerModeRequest):
    if body.voice_type not in VOICE_TYPES:
        raise HTTPException(400, detail=f"Tipo de voz no válido. Opciones: {list(VOICE_TYPES.keys())}")

    result = recommend_transposition(
        voice_type=body.voice_type,
        original_key_root=body.original_key_root,
        average_midi=body.average_midi,
    )
    return SingerModeResponse(**result)


@router.get("/voices/list")
async def list_voices():
    return {"voices": [{"id": k, "label": v["label"]} for k, v in VOICE_TYPES.items()]}
