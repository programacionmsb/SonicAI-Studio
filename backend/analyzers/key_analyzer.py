"""
Detección de tonalidad usando el algoritmo Krumhansl-Schmuckler
con características chroma de Librosa.
"""
from pathlib import Path
import numpy as np
from loguru import logger

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# Perfiles de Krumhansl-Kessler (1982)
MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])

ENHARMONIC = {
    "C#": "C#/Db", "D#": "D#/Eb", "F#": "F#/Gb",
    "G#": "G#/Ab", "A#": "A#/Bb",
}


def analyze_key(audio_path: Path) -> dict:
    import librosa

    logger.info(f"Analizando tonalidad: {audio_path.name}")
    y, sr = librosa.load(str(audio_path), sr=22050, mono=True)

    # HPSS para separar armónicos antes de chroma
    y_harmonic, _ = librosa.effects.hpss(y, margin=8)

    chroma = librosa.feature.chroma_cqt(y=y_harmonic, sr=sr, bins_per_octave=36)
    chroma_mean = np.mean(chroma, axis=1)

    # Correlación de Pearson contra todos los 24 perfiles (12 mayor + 12 menor)
    best_corr = -np.inf
    best_root = "C"
    best_scale = "Major"

    for i in range(12):
        major_rot = np.roll(MAJOR_PROFILE, i)
        minor_rot = np.roll(MINOR_PROFILE, i)

        c_major = float(np.corrcoef(chroma_mean, major_rot)[0, 1])
        c_minor = float(np.corrcoef(chroma_mean, minor_rot)[0, 1])

        if c_major > best_corr:
            best_corr = c_major
            best_root = NOTE_NAMES[i]
            best_scale = "Major"

        if c_minor > best_corr:
            best_corr = c_minor
            best_root = NOTE_NAMES[i]
            best_scale = "Minor"

    # Normaliza correlación de [-1,1] a [0,100]
    confidence = round(float((best_corr + 1) / 2 * 100), 1)
    display_root = ENHARMONIC.get(best_root, best_root)

    result = {
        "root": best_root,
        "display_root": display_root,
        "scale": best_scale,
        "confidence": confidence,
        "full_name": f"{display_root} {best_scale}",
        # Puntuación de las 12 notas para visualización de rueda de quintas
        "chroma_profile": [round(float(v), 4) for v in chroma_mean.tolist()],
    }

    logger.info(f"Tonalidad detectada: {result['full_name']} (conf. {confidence}%)")
    return result
