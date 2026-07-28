import asyncio
import uuid
from pathlib import Path
from loguru import logger

from backend.config.settings import settings
from backend.processors.demucs_processor import run_demucs_async
from backend.processors.uvr_processor import run_uvr_async
from backend.services.job_manager import job_manager, JobStatus
from backend.database.database import AsyncSessionLocal
from backend.database.models import SeparationJob


async def start_separation(
    audio_file_id: int,
    audio_path: Path,
    model: str,
    use_gpu: bool,
) -> str:
    job_id = uuid.uuid4().hex

    job_manager.create_job(job_id, audio_file_id)

    async with AsyncSessionLocal() as db:
        record = SeparationJob(
            job_id=job_id,
            audio_file_id=audio_file_id,
            model=model,
            status="pending",
        )
        db.add(record)
        await db.commit()

    asyncio.create_task(_run_separation(job_id, audio_path, model, use_gpu))
    logger.info(f"Separación iniciada: job={job_id} archivo={audio_path.name}")
    return job_id


async def _run_separation(job_id: str, audio_path: Path, model: str, use_gpu: bool) -> None:
    output_dir = settings.OUTPUT_DIR / job_id
    loop = asyncio.get_running_loop()

    def sync_progress(progress: int, message: str) -> None:
        status = JobStatus.DONE if progress == 100 else JobStatus.PROCESSING
        asyncio.run_coroutine_threadsafe(
            job_manager.update(job_id, progress=progress, message=message, status=status),
            loop,
        )

    await job_manager.update(
        job_id, status=JobStatus.LOADING, progress=0, message="Iniciando..."
    )

    try:
        if model == "uvr_2stems":
            tracks = await run_uvr_async(
                audio_path,
                output_dir,
                settings.AI_MODELS_DIR / "audio_separator",
                sync_progress,
            )
        else:
            tracks = await run_demucs_async(
                audio_path, output_dir, model, use_gpu, sync_progress
            )
        await job_manager.update(
            job_id,
            status=JobStatus.DONE,
            progress=100,
            message="Separación completada",
            tracks=tracks,
        )
        await _persist_result(job_id, tracks, "done")
        logger.info(f"Job {job_id} completado: {len(tracks)} pistas")
    except Exception as e:
        logger.error(f"Job {job_id} falló: {e}", exc_info=True)
        await job_manager.update(
            job_id,
            status=JobStatus.ERROR,
            progress=0,
            message="Error durante la separación",
            error=str(e),
        )
        await _persist_result(job_id, [], "error", str(e))


async def _persist_result(
    job_id: str,
    tracks: list[dict],
    status: str,
    error: str | None = None,
) -> None:
    from datetime import datetime
    from sqlalchemy import select

    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(SeparationJob).where(SeparationJob.job_id == job_id)
            )
            record = result.scalar_one_or_none()
            if record:
                record.status = status
                record.tracks = tracks
                record.finished_at = datetime.utcnow()
                record.error_message = error
                await db.commit()
    except Exception as e:
        logger.warning(f"No se pudo persistir resultado del job {job_id}: {e}")
