import os
import shutil
from pathlib import Path
from typing import Callable
from loguru import logger

_UVR_MODEL = "Kim_Vocal_2.onnx"


def _ensure_ffmpeg_in_path() -> None:
    """Copy imageio_ffmpeg binary as ffmpeg.exe into tools/bin and add to PATH."""
    try:
        import imageio_ffmpeg

        tools_bin = Path(__file__).resolve().parent.parent.parent / "tools" / "bin"
        tools_bin.mkdir(parents=True, exist_ok=True)
        ffmpeg_dest = tools_bin / "ffmpeg.exe"
        if not ffmpeg_dest.exists():
            shutil.copy2(imageio_ffmpeg.get_ffmpeg_exe(), ffmpeg_dest)
        tools_bin_str = str(tools_bin)
        if tools_bin_str not in os.environ.get("PATH", ""):
            os.environ["PATH"] = tools_bin_str + os.pathsep + os.environ.get("PATH", "")
    except ImportError:
        pass


def _run_uvr(
    audio_path: Path,
    output_dir: Path,
    model_dir: Path,
    progress_cb: Callable[[int, str], None],
) -> list[dict]:
    _ensure_ffmpeg_in_path()

    try:
        from audio_separator.separator import Separator
    except ImportError:
        raise RuntimeError(
            "audio-separator no está instalado. Ejecuta: pip install audio-separator onnxruntime"
        )

    output_dir.mkdir(parents=True, exist_ok=True)
    model_dir.mkdir(parents=True, exist_ok=True)

    progress_cb(5, "Inicializando separador UVR...")

    sep = Separator(
        output_dir=str(output_dir),
        model_file_dir=str(model_dir),
        output_format="WAV",
        log_level=30,  # WARNING — suppress INFO spam
    )

    progress_cb(10, f"Cargando modelo {_UVR_MODEL}...")
    sep.load_model(_UVR_MODEL)

    progress_cb(20, "Separando voces e instrumental...")
    logger.info(f"UVR | modelo={_UVR_MODEL} archivo={audio_path.name}")

    output_files = sep.separate(
        str(audio_path),
        custom_output_names={"Vocals": "vocals", "Instrumental": "instrumental"},
    )

    progress_cb(90, "Finalizando pistas...")

    stem_labels = {"vocals": "Vocals", "instrumental": "Instrumental"}
    tracks: list[dict] = []

    for out_file in output_files:
        out_path = Path(out_file)
        stem = out_path.stem.lower()
        # Map any "vocals"/"instrumental" variant to canonical name
        if "vocal" in stem:
            stem = "vocals"
        elif "instrumental" in stem or "inst" in stem:
            stem = "instrumental"
        final_path = output_dir / f"{stem}.wav"
        if out_path != final_path:
            shutil.move(str(out_path), str(final_path))
        tracks.append({
            "stem":     stem,
            "label":    stem_labels.get(stem, stem.capitalize()),
            "filename": f"{stem}.wav",
            "path":     str(final_path),
        })
        logger.info(f"UVR guardado: {final_path.name}")

    progress_cb(100, "Separación completada")
    return tracks


async def run_uvr_async(
    audio_path: Path,
    output_dir: Path,
    model_dir: Path,
    progress_cb: Callable[[int, str], None],
) -> list[dict]:
    import asyncio

    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(
        None, _run_uvr, audio_path, output_dir, model_dir, progress_cb
    )
