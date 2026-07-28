"""
Detección de acordes usando template matching sobre características chroma.
Detecta tríadas mayores y menores para las 12 notas.
"""
from pathlib import Path
import numpy as np
from loguru import logger

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# Intervalos: raíz, tercera, quinta
MAJOR_INTERVALS = [0, 4, 7]
MINOR_INTERVALS = [0, 3, 7]


def _build_templates() -> dict[str, np.ndarray]:
    templates: dict[str, np.ndarray] = {}
    for i, name in enumerate(NOTE_NAMES):
        t_maj = np.zeros(12)
        t_min = np.zeros(12)
        for iv in MAJOR_INTERVALS:
            t_maj[(i + iv) % 12] = 1.0
        for iv in MINOR_INTERVALS:
            t_min[(i + iv) % 12] = 1.0
        templates[f"{name} Major"] = t_maj / np.linalg.norm(t_maj)
        templates[f"{name} Minor"] = t_min / np.linalg.norm(t_min)
    return templates


CHORD_TEMPLATES = _build_templates()


def analyze_chords(audio_path: Path, max_chords: int = 200) -> list[dict]:
    import librosa
    from scipy.ndimage import median_filter  # type: ignore

    logger.info(f"Analizando acordes: {audio_path.name}")
    y, sr = librosa.load(str(audio_path), sr=22050, mono=True)

    # HPSS: separa armónicos para chroma más limpio
    y_harmonic, _ = librosa.effects.hpss(y, margin=8)

    # hop_length de ~500ms para segmentos de acorde
    hop_length = int(sr * 0.5)
    chroma = librosa.feature.chroma_cqt(
        y=y_harmonic, sr=sr, hop_length=hop_length, bins_per_octave=36
    )

    # Suavizado temporal con filtro mediano
    chroma_smooth = median_filter(chroma, size=(1, 5))

    frame_times = librosa.frames_to_time(
        np.arange(chroma_smooth.shape[1]), sr=sr, hop_length=hop_length
    )

    chord_sequence: list[dict] = []
    prev_chord = None

    for frame_idx in range(chroma_smooth.shape[1]):
        c = chroma_smooth[:, frame_idx]
        c_norm = c / (np.linalg.norm(c) + 1e-8)

        best_chord = "N.C."
        best_score = -np.inf

        for chord_name, template in CHORD_TEMPLATES.items():
            score = float(np.dot(c_norm, template))
            if score > best_score:
                best_score = score
                best_chord = chord_name

        # Solo agrega si cambia el acorde (deduplicación)
        if best_chord != prev_chord:
            chord_sequence.append(
                {
                    "time": round(float(frame_times[frame_idx]), 2),
                    "chord": best_chord,
                    "confidence": round(best_score, 3),
                }
            )
            prev_chord = best_chord

        if len(chord_sequence) >= max_chords:
            break

    logger.info(f"Acordes detectados: {len(chord_sequence)} cambios")
    return chord_sequence
