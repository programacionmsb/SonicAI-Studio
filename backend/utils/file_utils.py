import hashlib
import shutil
from pathlib import Path
from loguru import logger


def get_file_hash(file_path: Path) -> str:
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            sha256.update(chunk)
    return sha256.hexdigest()


def safe_delete(path: Path) -> None:
    try:
        if path.is_file():
            path.unlink()
        elif path.is_dir():
            shutil.rmtree(path)
    except Exception as e:
        logger.warning(f"Could not delete {path}: {e}")


def clean_temp_dir(temp_dir: Path, max_age_hours: int = 24) -> None:
    import time

    now = time.time()
    cutoff = now - (max_age_hours * 3600)

    for item in temp_dir.iterdir():
        try:
            if item.stat().st_mtime < cutoff:
                safe_delete(item)
                logger.info(f"Cleaned temp file: {item.name}")
        except Exception as e:
            logger.warning(f"Error cleaning {item}: {e}")


def format_file_size(size_bytes: int) -> str:
    for unit in ["B", "KB", "MB", "GB"]:
        if size_bytes < 1024:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024
    return f"{size_bytes:.1f} TB"
