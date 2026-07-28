from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from backend.models.schemas import ExportStartRequest, ExportStartResponse, ExportJobResponse
from backend.services.export_service import export_service

router = APIRouter(prefix="/export", tags=["export"])


@router.post("/start", response_model=ExportStartResponse)
async def start_export(req: ExportStartRequest):
    job_id = export_service.start(req.model_dump())
    return ExportStartResponse(success=True, job_id=job_id, message="Exportación iniciada")


@router.get("/{job_id}", response_model=ExportJobResponse)
async def get_export_job(job_id: str):
    state = export_service.get_state(job_id)
    if not state:
        raise HTTPException(status_code=404, detail="Export job not found")
    return ExportJobResponse(
        job_id=state.job_id,
        status=state.status,
        progress=state.progress,
        message=state.message,
        filename=state.filename,
        error=state.error,
    )


@router.get("/{job_id}/download")
async def download_export(job_id: str):
    state = export_service.get_state(job_id)
    if not state or state.status != "done" or not state.output_path:
        raise HTTPException(status_code=404, detail="Export not ready")
    return FileResponse(
        str(state.output_path),
        media_type="application/octet-stream",
        filename=state.filename,
    )
