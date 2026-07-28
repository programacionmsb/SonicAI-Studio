"""
Detección de notas por pista.
Usa CREPE (si está instalado) o librosa pYIN como fallback.
"""
from pathlib import Path
from collections import Counter
import numpy as np
from loguru import logger

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


def midi_to_note(midi: int) -> str:
    octave = midi // 12 - 1
    name = NOTE_NAMES[midi % 12]
    return f"{name}{octave}"


def freq_to_midi(freq: float) -> int:
    if freq <= 0:
        return 0
    return round(12 * np.log2(freq / 440.0) + 69)


def _note_entry(freq: float) -> dict:
    midi = freq_to_midi(freq)
    return {
        "note": midi_to_note(midi),
        "midi": int(midi),
        "freq_hz": round(float(freq), 2),
    }


def analyze_notes(audio_path: Path) -> dict:
    import librosa

    logger.info(f"Analizando notas: {audio_path.name}")
    y, sr = librosa.load(str(audio_path), sr=22050, mono=True)

    freqs: np.ndarray
    times: np.ndarray

    # Intenta CREPE primero (más preciso)
    try:
        import crepe  # type: ignore
        logger.debug("Usando CREPE para detección de f0")
        time_arr, freq_arr, conf_arr, _ = crepe.predict(
            y, sr, viterbi=True, step_size=50, verbose=0
        )
        mask = (conf_arr > 0.5) & (freq_arr > 30)
        times = time_arr[mask]
        freqs = freq_arr[mask]
    except ImportError:
        # Fallback a librosa pYIN
        logger.debug("CREPE no disponible, usando librosa pYIN")
        f0, voiced_flag, _ = librosa.pyin(
            y,
            fmin=float(librosa.note_to_hz("C2")),
            fmax=float(librosa.note_to_hz("C7")),
            sr=sr,
        )
        t_arr = librosa.times_like(f0, sr=sr)
        valid = voiced_flag & ~np.isnan(f0) & (f0 > 30)
        freqs = f0[valid].astype(float)
        times = t_arr[valid]

    if len(freqs) == 0:
        logger.warning(f"No se detectaron notas en {audio_path.name}")
        return _empty_result()

    midis = np.array([freq_to_midi(f) for f in freqs])
    midis = midis[(midis >= 24) & (midis <= 108)]  # C1–C8

    if len(midis) == 0:
        return _empty_result()

    note_counter = Counter(midi_to_note(m) for m in midis)
    main_note = note_counter.most_common(1)[0][0]

    avg_midi = int(round(float(np.mean(midis))))
    avg_freq = float(440.0 * 2 ** ((avg_midi - 69) / 12))

    lowest_midi = int(np.min(midis))
    highest_midi = int(np.max(midis))
    lowest_freq = float(440.0 * 2 ** ((lowest_midi - 69) / 12))
    highest_freq = float(440.0 * 2 ** ((highest_midi - 69) / 12))

    # Serie temporal submuestreada (máx 300 puntos para frontend)
    step = max(1, len(freqs) // 300)
    time_series = [
        {"time": round(float(t), 2), "freq": round(float(f), 2), "note": midi_to_note(freq_to_midi(float(f)))}
        for t, f in zip(times[::step], freqs[::step])
        if f > 30
    ]

    result = {
        "lowest":  _note_entry(lowest_freq),
        "highest": _note_entry(highest_freq),
        "average": _note_entry(avg_freq),
        "main_note": main_note,
        "range_label": f"{midi_to_note(lowest_midi)} – {midi_to_note(highest_midi)}",
        "range_semitones": int(highest_midi - lowest_midi),
        "detected_count": len(midis),
        "top_notes": [
            {"note": note, "count": count}
            for note, count in note_counter.most_common(5)
        ],
        "time_series": time_series,
    }

    logger.info(
        f"Notas analizadas: rango {result['range_label']}, "
        f"principal={main_note}, total={len(midis)}"
    )
    return result


def _empty_result() -> dict:
    return {
        "lowest": None,
        "highest": None,
        "average": None,
        "main_note": None,
        "range_label": "N/A",
        "range_semitones": 0,
        "detected_count": 0,
        "top_notes": [],
        "time_series": [],
    }
