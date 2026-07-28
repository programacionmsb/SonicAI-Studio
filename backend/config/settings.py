import os
from pydantic_settings import BaseSettings
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    # App
    APP_NAME: str = "SonicAI Studio"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Server
    HOST: str = "127.0.0.1"
    PORT: int = 8000

    # Paths
    UPLOAD_DIR: Path = BASE_DIR / "uploads"
    OUTPUT_DIR: Path = BASE_DIR / "outputs"
    TEMP_DIR: Path = BASE_DIR / "temp"
    LOGS_DIR: Path = BASE_DIR / "logs"
    AI_MODELS_DIR: Path = BASE_DIR / "ai_models"
    DB_PATH: Path = BASE_DIR / "config" / "sonicai.db"

    # Audio
    ALLOWED_EXTENSIONS: list[str] = ["mp3", "wav", "flac", "aac", "m4a", "ogg"]
    MAX_FILE_SIZE_MB: int = 500

    # Processing
    USE_GPU: bool = False
    DEMUCS_MODEL: str = "htdemucs"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()

# Ensure required directories exist
for path in [
    settings.UPLOAD_DIR,
    settings.OUTPUT_DIR,
    settings.TEMP_DIR,
    settings.LOGS_DIR,
    settings.AI_MODELS_DIR,
    settings.DB_PATH.parent,
]:
    path.mkdir(parents=True, exist_ok=True)

# Redirigir caché de HuggingFace/Torch a la carpeta ai_models del proyecto
os.environ.setdefault("HUGGINGFACE_HUB_CACHE", str(settings.AI_MODELS_DIR / "hub"))
os.environ.setdefault("TORCH_HOME", str(settings.AI_MODELS_DIR / "torch"))

# Forzar modo offline — nunca descarga nada de internet
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
