from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import FileResponse
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from loguru import logger

from backend.database.database import get_db
from backend.models.schemas import AudioFileResponse, UploadResponse, ErrorResponse
from backend.services import audio_service

router = APIRouter(prefix="/audio", tags=["audio"])


@router.post("/upload", response_model=UploadResponse)
async def upload_audio(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    logger.info(f"Upload request: {file.filename}")

    try:
        content = await file.read()
        audio_record = await audio_service.save_uploaded_file(content, file.filename, db)
        return UploadResponse(
            success=True,
            message="File uploaded successfully",
            file=AudioFileResponse.model_validate(audio_record),
        )
    except ValueError as e:
        logger.warning(f"Upload rejected: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Upload error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error during upload")


@router.get("/", response_model=list[AudioFileResponse])
async def list_audio_files(db: AsyncSession = Depends(get_db)):
    files = await audio_service.list_audio_files(db)
    return [AudioFileResponse.model_validate(f) for f in files]


@router.get("/{file_id}", response_model=AudioFileResponse)
async def get_audio_file(file_id: int, db: AsyncSession = Depends(get_db)):
    audio = await audio_service.get_audio_file(file_id, db)
    if not audio:
        raise HTTPException(status_code=404, detail="Audio file not found")
    return AudioFileResponse.model_validate(audio)


@router.get("/{file_id}/stream")
async def stream_audio(file_id: int, db: AsyncSession = Depends(get_db)):
    audio = await audio_service.get_audio_file(file_id, db)
    if not audio:
        raise HTTPException(status_code=404, detail="Audio file not found")

    file_path = Path(audio.file_path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found on disk")

    media_types = {
        "mp3": "audio/mpeg",
        "wav": "audio/wav",
        "flac": "audio/flac",
        "aac": "audio/aac",
        "m4a": "audio/mp4",
        "ogg": "audio/ogg",
    }
    media_type = media_types.get(audio.format, "application/octet-stream")

    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=audio.original_name,
    )


@router.delete("/{file_id}")
async def delete_audio_file(file_id: int, db: AsyncSession = Depends(get_db)):
    deleted = await audio_service.delete_audio_file(file_id, db)
    if not deleted:
        raise HTTPException(status_code=404, detail="Audio file not found")
    return {"success": True, "message": "File deleted"}
