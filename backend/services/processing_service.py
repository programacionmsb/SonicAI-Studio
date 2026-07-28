import asyncio
import uuid
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Optional
from loguru import logger

from backend.config.settings import settings
from backend.processors.audio_processor import pitch_shift, time_stretch
from backend.database.database import AsyncSessionLocal
from backend.database.models import ProcessingJob


@dataclass
class ProcessingState:
    job_id: str
    operation: str          # "pitch_shift" | "time_stretch"
    source_label: str
    status: str = "pending"
    progress: int = 0
    message: str = ""
    result_path: Optional[str] = None
    error: Optional[str] = None


_jobs: dict[str, ProcessingState] = {}


def get_job(job_id: str) -> Optional[ProcessingState]:
    return _jobs.get(job_id)


async def start_processing(
    source_path: Path,
    source_label: str,
    operation: str,
    semitones: Optional[float] = None,
    rate: Optional[float] = None,
) -> str:
    job_id = uuid.uuid4().hex
    state = ProcessingState(job_id=job_id, operation=operation, source_label=source_label)
    _jobs[job_id] = state

    output_path = settings.OUTPUT_DIR / "processed" / job_id / "result.wav"

    async with AsyncSessionLocal() as db:
        record = ProcessingJob(
            job_id=job_id,
            operation=operation,
            source_path=str(source_path),
            source_label=source_label,
            parameters={"semitones": semitones, "rate": rate},
            status="pending",
        )
        db.add(record)
        await db.commit()

    asyncio.create_task(
        _run(job_id, source_path, output_path, operation, semitones, rate)
    )
    logger.info(f"Procesamiento iniciado: {job_id} op={operation}")
    return job_id


async def _run(
    job_id: str,
    source_path: Path,
    output_path: Path,
    operation: str,
    semitones: Optional[float],
    rate: Optional[float],
) -> None:
    state = _jobs[job_id]
    loop = asyncio.get_running_loop()

    def sync_cb(progress: int, message: str) -> None:
        state.progress = progress
        state.message = message
        state.status = "processing"

    state.status = "processing"
    state.progress = 5
    state.message = "Iniciando..."

    try:
        if operation == "pitch_shift":
            await loop.run_in_executor(
                None, pitch_shift, source_path, semitones, output_path, sync_cb
            )
        elif operation == "time_stretch":
            await loop.run_in_executor(
                None, time_stretch, source_path, rate, output_path, sync_cb
            )
        else:
            raise ValueError(f"Operación desconocida: {operation}")

        state.status = "done"
        state.progress = 100
        state.message = "Proceso completado"
        state.result_path = str(output_path)

        await _persist(job_id, str(output_path), "done")
        logger.info(f"Job {job_id} completado → {output_path.name}")

    except Exception as e:
        logger.error(f"Job {job_id} falló: {e}", exc_info=True)
        state.status = "error"
        state.progress = 0
        state.message = "Error durante el procesamiento"
        state.error = str(e)
        await _persist(job_id, None, "error", str(e))


async def _persist(
    job_id: str,
    result_path: Optional[str],
    status: str,
    error: Optional[str] = None,
) -> None:
    from sqlalchemy import select

    try:
        async with AsyncSessionLocal() as db:
            res = await db.execute(
                select(ProcessingJob).where(ProcessingJob.job_id == job_id)
            )
            record = res.scalar_one_or_none()
            if record:
                record.status = status
                record.result_path = result_path
                record.error_message = error
                record.finished_at = datetime.utcnow()
                await db.commit()
    except Exception as e:
        logger.warning(f"No se pudo persistir job {job_id}: {e}")
