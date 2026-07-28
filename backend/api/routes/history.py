from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from backend.database.database import get_db
from backend.database.models import SeparationJob, ProcessingJob, AudioFile, AnalysisResult

router = APIRouter(prefix="/history", tags=["history"])


@router.get("/")
async def get_history(limit: int = 40, db: AsyncSession = Depends(get_db)):
    # Separations joined with audio file name
    sep_rows = (
        await db.execute(
            select(SeparationJob, AudioFile.original_name)
            .join(AudioFile, SeparationJob.audio_file_id == AudioFile.id, isouter=True)
            .order_by(desc(SeparationJob.created_at))
            .limit(limit)
        )
    ).all()

    separations = [
        {
            "job_id": r.SeparationJob.job_id,
            "model": r.SeparationJob.model,
            "status": r.SeparationJob.status,
            "audio_name": r.original_name or "—",
            "track_count": len(r.SeparationJob.tracks or []),
            "created_at": r.SeparationJob.created_at.isoformat() if r.SeparationJob.created_at else None,
            "finished_at": r.SeparationJob.finished_at.isoformat() if r.SeparationJob.finished_at else None,
        }
        for r in sep_rows
    ]

    # Processing jobs
    proc_rows = (
        await db.execute(
            select(ProcessingJob).order_by(desc(ProcessingJob.created_at)).limit(limit)
        )
    ).scalars().all()

    processing = [
        {
            "job_id": r.job_id,
            "operation": r.operation,
            "source_label": r.source_label,
            "parameters": r.parameters or {},
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "finished_at": r.finished_at.isoformat() if r.finished_at else None,
        }
        for r in proc_rows
    ]

    # Analysis results
    anal_rows = (
        await db.execute(
            select(AnalysisResult).order_by(desc(AnalysisResult.created_at)).limit(limit)
        )
    ).scalars().all()

    analyses = [
        {
            "analysis_id": r.analysis_id,
            "source_label": r.source_label,
            "status": r.status,
            "key": r.key_result,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in anal_rows
    ]

    return {"separations": separations, "processing": processing, "analyses": analyses}
