"""
Resolución de FFmpeg.

FFmpeg no se versiona en el repositorio (el binario pesa ~84 MB). Se resuelve
en tiempo de ejecución desde el PATH del sistema o, si no está, se copia a
tools/bin/ desde el paquete imageio-ffmpeg (declarado en requirements.txt).
"""
import os
import shutil
from pathlib import Path
from typing import Optional

from loguru import logger

_PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
_TOOLS_BIN = _PROJECT_ROOT / "tools" / "bin"
_EXE_NAME = "ffmpeg.exe" if os.name == "nt" else "ffmpeg"

_cached_exe: Optional[str] = None


def _prepend_to_path(directory: Path) -> None:
    entry = str(directory)
    current = os.environ.get("PATH", "")
    if entry not in current.split(os.pathsep):
        os.environ["PATH"] = entry + os.pathsep + current


def _provision_from_imageio() -> Optional[Path]:
    """Copia el binario de imageio-ffmpeg a tools/bin como ffmpeg."""
    try:
        import imageio_ffmpeg
    except ImportError:
        logger.warning(
            "FFmpeg no disponible: no está en el PATH y falta el paquete imageio-ffmpeg. "
            "Ejecuta 'pip install -r requirements.txt' o añade FFmpeg al PATH."
        )
        return None

    try:
        _TOOLS_BIN.mkdir(parents=True, exist_ok=True)
        dest = _TOOLS_BIN / _EXE_NAME
        shutil.copy2(imageio_ffmpeg.get_ffmpeg_exe(), dest)
        logger.info(f"FFmpeg provisionado en {dest}")
        return dest
    except Exception as e:
        logger.warning(f"No se pudo provisionar FFmpeg desde imageio-ffmpeg: {e}")
        return None


def get_ffmpeg_exe() -> Optional[str]:
    """Ruta al ejecutable de FFmpeg, o None si no se pudo resolver.

    Orden: PATH del sistema → copia previa en tools/bin → imageio-ffmpeg.
    Deja tools/bin en el PATH del proceso para que las librerías que invocan
    "ffmpeg" por nombre (audio-separator, demucs) también lo encuentren.
    """
    global _cached_exe
    if _cached_exe:
        return _cached_exe

    system_exe = shutil.which("ffmpeg")
    if system_exe:
        _cached_exe = system_exe
        return _cached_exe

    bundled = _TOOLS_BIN / _EXE_NAME
    if not bundled.exists():
        provisioned = _provision_from_imageio()
        if provisioned is None:
            return None
        bundled = provisioned

    _prepend_to_path(_TOOLS_BIN)
    _cached_exe = str(bundled)
    return _cached_exe


def require_ffmpeg_exe() -> str:
    """Como get_ffmpeg_exe, pero lanza un error explicativo si no está."""
    exe = get_ffmpeg_exe()
    if exe is None:
        raise RuntimeError(
            "FFmpeg no está disponible y es necesario para este formato. "
            "Ejecuta 'pip install -r requirements.txt' o añade FFmpeg al PATH. "
            "Alternativa: exporta en WAV o FLAC, que no lo requieren."
        )
    return exe


def ensure_ffmpeg_in_path() -> None:
    """Garantiza que "ffmpeg" sea invocable por nombre desde este proceso."""
    get_ffmpeg_exe()
