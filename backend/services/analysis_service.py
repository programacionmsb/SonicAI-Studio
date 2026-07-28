import asyncio
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Optional
from loguru import logger

from backend.analyzers import key_analyzer, note_analyzer, chord_analyzer
from backend.config.settings import settings
from backend.database.database import AsyncSessionLocal
from backend.database.models import AnalysisResult


@dataclass
class AnalysisJob:
    analysis_id: str
    source_label: str
    status: str = "pending"
    progress: int = 0
    message: str = ""
    key: Optional[dict] = None
    notes: Optional[dict] = None
    chords: Optional[list] = field(default_factory=list)
    error: Optional[str] = None


_jobs: dict[str, AnalysisJob] = {}


def get_job(analysis_id: str) -> Optional[AnalysisJob]:
    return _jobs.get(analysis_id)


async def start_analysis(
    source_path: Path,
    source_label: str,
    audio_file_id: Optional[int] = None,
) -> str:
    analysis_id = uuid.uuid4().hex
    job = AnalysisJob(analysis_id=analysis_id, source_label=source_label)
    _jobs[analysis_id] = job

    async with AsyncSessionLocal() as db:
        record = AnalysisResult(
            analysis_id=analysis_id,
            audio_file_id=audio_file_id,
            source_path=str(source_path),
            source_label=source_label,
            status="pending",
        )
        db.add(record)
        await db.commit()

    asyncio.create_task(_run_analysis(analysis_id, source_path))
    logger.info(f"Análisis iniciado: {analysis_id} -> {source_path.name}")
    return analysis_id


async def _run_analysis(analysis_id: str, source_path: Path) -> None:
    job = _jobs[analysis_id]
    loop = asyncio.get_running_loop()

    def _update(progress: int, message: str, **kwargs) -> None:
        job.progress = progress
        job.message = message
        job.status = "processing"
        for k, v in kwargs.items():
            setattr(job, k, v)

    _update(5, "Iniciando análisis...")

    try:
        # --- 1. Tonalidad (rápido, ~2s) ---
        _update(10, "Detectando tonalidad...")
        key = await loop.run_in_executor(None, key_analyzer.analyze_key, source_path)
        _update(35, "Tonalidad detectada", key=key)

        # --- 2. Notas (medio, ~5-30s según herramienta) ---
        _update(40, "Analizando notas y frecuencias...")
        notes = await loop.run_in_executor(None, note_analyzer.analyze_notes, source_path)
        _update(70, "Notas analizadas", notes=notes)

        # --- 3. Acordes (medio, ~3-8s) ---
        _update(75, "Detectando progresión de acordes...")
        chords = await loop.run_in_executor(None, chord_analyzer.analyze_chords, source_path)
        _update(95, "Acordes detectados", chords=chords)

        # Finalizar
        job.status = "done"
        job.progress = 100
        job.message = "Análisis completado"
        job.key = key
        job.notes = notes
        job.chords = chords

        await _persist(analysis_id, key, notes, chords, "done")
        logger.info(f"Análisis {analysis_id} completado")

    except Exception as e:
        logger.error(f"Análisis {analysis_id} falló: {e}", exc_info=True)
        job.status = "error"
        job.progress = 0
        job.message = "Error durante el análisis"
        job.error = str(e)
        await _persist(analysis_id, None, None, None, "error", str(e))


async def _persist(
    analysis_id: str,
    key: Optional[dict],
    notes: Optional[dict],
    chords: Optional[list],
    status: str,
    error: Optional[str] = None,
) -> None:
    from sqlalchemy import select

    try:
        async with AsyncSessionLocal() as db:
            res = await db.execute(
                select(AnalysisResult).where(AnalysisResult.analysis_id == analysis_id)
            )
            record = res.scalar_one_or_none()
            if record:
                record.status = status
                record.key_result = key
                record.notes_result = notes
                record.chords_result = chords
                record.error_message = error
                record.finished_at = datetime.utcnow()
                await db.commit()
    except Exception as e:
        logger.warning(f"No se pudo persistir análisis {analysis_id}: {e}")
