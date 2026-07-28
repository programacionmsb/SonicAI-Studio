import shutil
import uuid
from pathlib import Path
from typing import Optional

import mutagen
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from backend.config.settings import settings
from backend.database.models import AudioFile
from backend.models.schemas import AudioMetadata
from backend.utils.file_utils import get_file_hash, format_file_size


ALLOWED_MIMETYPES = {
    "mp3": "audio/mpeg",
    "wav": "audio/wav",
    "flac": "audio/flac",
    "aac": "audio/aac",
    "m4a": "audio/mp4",
    "ogg": "audio/ogg",
}


def extract_metadata(file_path: Path) -> AudioMetadata:
    try:
        audio = mutagen.File(file_path)
        if audio is None:
            return AudioMetadata()

        duration = audio.info.length if hasattr(audio, "info") else None
        sample_rate = getattr(audio.info, "sample_rate", None)
        bitrate = getattr(audio.info, "bitrate", None)
        channels = getattr(audio.info, "channels", None)

        return AudioMetadata(
            duration_seconds=round(duration, 2) if duration else None,
            sample_rate=sample_rate,
            bitrate=bitrate,
            channels=channels,
        )
    except Exception as e:
        logger.warning(f"Could not extract metadata from {file_path.name}: {e}")
        return AudioMetadata()


async def save_uploaded_file(
    file_content: bytes,
    original_filename: str,
    db: AsyncSession,
) -> AudioFile:
    extension = Path(original_filename).suffix.lstrip(".").lower()

    if extension not in settings.ALLOWED_EXTENSIONS:
        raise ValueError(f"Format '{extension}' not supported. Allowed: {settings.ALLOWED_EXTENSIONS}")

    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if len(file_content) > max_bytes:
        raise ValueError(f"File exceeds maximum size of {settings.MAX_FILE_SIZE_MB} MB")

    file_hash = _hash_bytes(file_content)

    # Check for duplicate
    existing = await db.execute(select(AudioFile).where(AudioFile.file_hash == file_hash))
    existing_file = existing.scalar_one_or_none()
    if existing_file:
        logger.info(f"Duplicate file detected: {original_filename} -> returning existing record")
        return existing_file

    unique_name = f"{uuid.uuid4().hex}.{extension}"
    dest_path = settings.UPLOAD_DIR / unique_name

    dest_path.write_bytes(file_content)
    logger.info(f"Saved file: {unique_name} ({format_file_size(len(file_content))})")

    metadata = extract_metadata(dest_path)

    audio_record = AudioFile(
        filename=unique_name,
        original_name=original_filename,
        file_hash=file_hash,
        file_path=str(dest_path),
        format=extension,
        size_bytes=len(file_content),
        duration_seconds=metadata.duration_seconds,
        sample_rate=metadata.sample_rate,
        bitrate=metadata.bitrate,
        channels=metadata.channels,
    )

    db.add(audio_record)
    await db.flush()
    await db.refresh(audio_record)
    return audio_record


async def list_audio_files(db: AsyncSession) -> list[AudioFile]:
    result = await db.execute(select(AudioFile).order_by(AudioFile.uploaded_at.desc()))
    return list(result.scalars().all())


async def get_audio_file(file_id: int, db: AsyncSession) -> Optional[AudioFile]:
    result = await db.execute(select(AudioFile).where(AudioFile.id == file_id))
    return result.scalar_one_or_none()


async def delete_audio_file(file_id: int, db: AsyncSession) -> bool:
    audio = await get_audio_file(file_id, db)
    if not audio:
        return False

    file_path = Path(audio.file_path)
    if file_path.exists():
        file_path.unlink()
        logger.info(f"Deleted file: {audio.filename}")

    await db.delete(audio)
    return True


def _hash_bytes(data: bytes) -> str:
    import hashlib
    return hashlib.sha256(data).hexdigest()
