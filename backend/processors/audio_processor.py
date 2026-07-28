"""
Procesamiento de audio: pitch shift y time stretch.
Usa pyrubberband si está disponible, librosa como fallback.
"""
from pathlib import Path
from typing import Callable, Optional
import numpy as np
import soundfile as sf
from loguru import logger


def _load_stereo(audio_path: Path):
    """Carga audio siempre como (samples, channels) float32."""
    y, sr = sf.read(str(audio_path), always_2d=True, dtype="float32")
    return y, sr


def pitch_shift(
    audio_path: Path,
    semitones: float,
    output_path: Path,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> None:
    y, sr = _load_stereo(audio_path)
    n_channels = y.shape[1]

    if progress_cb:
        progress_cb(15, f"Cargado audio ({n_channels} canal{'es' if n_channels > 1 else ''})")

    shifted_channels: list[np.ndarray] = []

    try:
        import pyrubberband as pyrb  # type: ignore

        logger.debug(f"Usando pyrubberband para pitch shift {semitones:+.1f} st")
        for ch in range(n_channels):
            shifted_channels.append(pyrb.pitch_shift(y[:, ch], sr, n_steps=semitones))
            if progress_cb:
                progress_cb(30 + ch * 30, f"Procesando canal {ch + 1}/{n_channels}...")

    except ImportError:
        import librosa

        logger.debug("pyrubberband no disponible — usando librosa")
        for ch in range(n_channels):
            shifted_channels.append(
                librosa.effects.pitch_shift(y[:, ch], sr=sr, n_steps=semitones)
            )
            if progress_cb:
                progress_cb(30 + ch * 30, f"Procesando canal {ch + 1}/{n_channels}...")

    y_out = np.stack(shifted_channels, axis=1)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(output_path), y_out, sr)

    if progress_cb:
        progress_cb(100, "Completado")

    logger.info(f"Pitch shift {semitones:+.1f} st → {output_path.name}")


def time_stretch(
    audio_path: Path,
    rate: float,
    output_path: Path,
    progress_cb: Optional[Callable[[int, str], None]] = None,
) -> None:
    """
    rate > 1.0 → más rápido (duración menor)
    rate < 1.0 → más lento (duración mayor)
    El tono se mantiene.
    """
    y, sr = _load_stereo(audio_path)
    n_channels = y.shape[1]

    if progress_cb:
        progress_cb(15, f"Cargado audio ({n_channels} canal{'es' if n_channels > 1 else ''})")

    stretched_channels: list[np.ndarray] = []

    try:
        import pyrubberband as pyrb  # type: ignore

        logger.debug(f"Usando pyrubberband para time stretch ×{rate}")
        for ch in range(n_channels):
            stretched_channels.append(pyrb.time_stretch(y[:, ch], sr, rate=rate))
            if progress_cb:
                progress_cb(30 + ch * 30, f"Procesando canal {ch + 1}/{n_channels}...")

    except ImportError:
        import librosa

        logger.debug("pyrubberband no disponible — usando librosa")
        for ch in range(n_channels):
            stretched_channels.append(
                librosa.effects.time_stretch(y[:, ch], rate=rate)
            )
            if progress_cb:
                progress_cb(30 + ch * 30, f"Procesando canal {ch + 1}/{n_channels}...")

    y_out = np.stack(stretched_channels, axis=1)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(output_path), y_out, sr)

    if progress_cb:
        progress_cb(100, "Completado")

    logger.info(f"Time stretch ×{rate} → {output_path.name}")


# --- Modo Cantante ---

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

NOTE_TO_MIDI: dict[str, int] = {
    "C": 60, "C#": 61, "Db": 61, "D": 62, "D#": 63, "Eb": 63,
    "E": 64, "F": 65, "F#": 66, "Gb": 66, "G": 67, "G#": 68,
    "Ab": 68, "A": 69, "A#": 70, "Bb": 70, "B": 71,
}

VOICE_TYPES: dict[str, dict] = {
    "bajo":      {"label": "Bajo (hombre grave)",    "center_midi": 48, "range": (36, 64)},
    "baritono":  {"label": "Barítono (hombre medio)", "center_midi": 55, "range": (41, 67)},
    "tenor":     {"label": "Tenor (hombre agudo)",   "center_midi": 62, "range": (48, 72)},
    "contralto": {"label": "Contralto (mujer grave)", "center_midi": 57, "range": (53, 77)},
    "mezzo":     {"label": "Mezzo-soprano (mujer media)", "center_midi": 62, "range": (57, 81)},
    "soprano":   {"label": "Soprano (mujer aguda)",  "center_midi": 67, "range": (60, 84)},
}


def _midi_to_note(midi: int) -> str:
    return f"{NOTE_NAMES[midi % 12]}{midi // 12 - 1}"


def recommend_transposition(
    voice_type: str,
    original_key_root: Optional[str] = None,
    average_midi: Optional[int] = None,
) -> dict:
    vtype = VOICE_TYPES.get(voice_type, VOICE_TYPES["baritono"])
    voice_center = vtype["center_midi"]

    if average_midi is not None:
        # Centrar alrededor del promedio de la voz detectada
        current_center = average_midi
    elif original_key_root:
        # Estima el centro vocal a partir de la tonalidad
        base = NOTE_TO_MIDI.get(original_key_root, 60)
        # Las voces suelen cantar en la 4a octava; escala la nota raíz al rango vocal
        current_center = base  # aproximación
    else:
        current_center = 60  # C4 por defecto

    raw = voice_center - current_center
    recommended = max(-12, min(12, raw))

    direction = "up" if recommended > 0 else ("down" if recommended < 0 else "none")
    abs_st = abs(recommended)
    st_label = f"semitono{'s' if abs_st != 1 else ''}"

    if recommended == 0:
        label = "La tonalidad ya es óptima para tu voz"
    elif direction == "up":
        label = f"Subir {abs_st} {st_label}"
    else:
        label = f"Bajar {abs_st} {st_label}"

    return {
        "recommended_semitones": recommended,
        "voice_type": voice_type,
        "voice_label": vtype["label"],
        "voice_center_note": _midi_to_note(voice_center),
        "current_center_note": _midi_to_note(current_center),
        "direction": direction,
        "label": label,
        "voice_range": {
            "low": _midi_to_note(vtype["range"][0]),
            "high": _midi_to_note(vtype["range"][1]),
        },
    }
