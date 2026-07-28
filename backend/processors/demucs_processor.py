import os
from pathlib import Path
from typing import Callable
from loguru import logger

# Modelo interno usado para separación 2-stem (voces + instrumental)
_2STEM_BASE_MODEL = "htdemucs_ft"
_INSTRUMENTAL_STEMS = {"drums", "bass", "other", "guitar", "piano"}


def _run_demucs(
    audio_path: Path,
    output_dir: Path,
    model: str,
    use_gpu: bool,
    progress_cb: Callable[[int, str], None],
) -> list[dict]:
    try:
        from demucs.api import Separator, save_audio
    except ImportError:
        raise RuntimeError("Demucs no está instalado. Ejecuta: pip install demucs")

    import torch

    two_stem_mode = model == "htdemucs_2stems"
    actual_model  = _2STEM_BASE_MODEL if two_stem_mode else model

    device = "cuda" if (use_gpu and torch.cuda.is_available()) else "cpu"
    cache = os.environ.get("HUGGINGFACE_HUB_CACHE", "~/.cache/huggingface/hub")
    offline = os.environ.get("HF_HUB_OFFLINE", "0")
    logger.info(f"Demucs | modelo={actual_model} dispositivo={device} 2stem={two_stem_mode}")
    logger.info(f"Demucs | cache={cache} offline={offline}")

    progress_cb(5, "Inicializando modelo de IA...")

    def _demucs_callback(info: dict):
        models     = info.get("models", 1)
        model_idx  = info.get("model_idx_in_bag", 0)
        audio_len  = info.get("audio_length", 1)
        seg_offset = info.get("segment_offset", 0)
        state      = info.get("state", "")
        frac       = (model_idx + seg_offset / max(audio_len, 1)) / max(models, 1)
        pct        = 15 + int(frac * 75)
        if state == "start":
            progress_cb(pct, f"Separando segmento... ({model_idx + 1}/{models})")
        elif state == "end":
            progress_cb(min(pct + 5, 88), "Segmento procesado...")

    separator = Separator(model=actual_model, device=device, callback=_demucs_callback)

    progress_cb(15, "Cargando archivo de audio...")
    _, separated = separator.separate_audio_file(audio_path)

    if two_stem_mode:
        progress_cb(90, "Combinando pistas instrumentales...")
        separated = _merge_to_2stems(separated)

    progress_cb(90, "Guardando pistas separadas...")
    output_dir.mkdir(parents=True, exist_ok=True)

    stem_labels = {
        "vocals":       "Vocals",
        "instrumental": "Instrumental",
        "drums":        "Drums",
        "bass":         "Bass",
        "other":        "Other",
        "guitar":       "Guitar",
        "piano":        "Piano",
    }

    tracks: list[dict] = []
    for stem_name, wav_tensor in separated.items():
        out_path = output_dir / f"{stem_name}.wav"
        save_audio(wav_tensor, out_path, samplerate=separator.samplerate)
        tracks.append({
            "stem":     stem_name,
            "label":    stem_labels.get(stem_name, stem_name.capitalize()),
            "filename": f"{stem_name}.wav",
            "path":     str(out_path),
        })
        logger.info(f"Guardado: {out_path.name}")

    progress_cb(100, "Separación completada")
    return tracks


def _merge_to_2stems(separated: dict) -> dict:
    """Fusiona todos los stems no-vocales en una pista 'instrumental'."""
    import torch

    vocals       = separated.get("vocals")
    other_stems  = [v for k, v in separated.items() if k in _INSTRUMENTAL_STEMS]

    if not other_stems:
        return separated

    instrumental = torch.zeros_like(other_stems[0])
    for stem in other_stems:
        instrumental = instrumental + stem

    # Normalizar para evitar clipping
    peak = instrumental.abs().max()
    if peak > 1.0:
        instrumental = instrumental / peak

    result = {}
    if vocals is not None:
        result["vocals"] = vocals
    result["instrumental"] = instrumental
    return result


async def run_demucs_async(
    audio_path: Path,
    output_dir: Path,
    model: str,
    use_gpu: bool,
    progress_cb: Callable[[int, str], None],
) -> list[dict]:
    import asyncio

    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(
        None, _run_demucs, audio_path, output_dir, model, use_gpu, progress_cb
    )
