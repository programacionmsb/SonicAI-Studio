import asyncio
import uuid
import numpy as np
import soundfile as sf
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

from backend.config.settings import settings
from backend.utils.ffmpeg_utils import require_ffmpeg_exe


@dataclass
class ExportState:
    job_id: str
    status: str = "pending"
    progress: int = 0
    message: str = ""
    output_path: Optional[Path] = None
    filename: str = ""
    error: Optional[str] = None


_jobs: dict[str, ExportState] = {}


class ExportService:
    def start(self, params: dict) -> str:
        job_id = str(uuid.uuid4())
        _jobs[job_id] = ExportState(job_id=job_id)
        asyncio.create_task(self._run(job_id, params))
        return job_id

    def get_state(self, job_id: str) -> Optional[ExportState]:
        return _jobs.get(job_id)

    async def _run(self, job_id: str, params: dict):
        loop = asyncio.get_event_loop()
        state = _jobs[job_id]
        try:
            await loop.run_in_executor(None, self._export_sync, job_id, params)
        except Exception as e:
            state.status = "error"
            state.error = str(e)
            state.message = f"Error: {e}"

    def _export_sync(self, job_id: str, params: dict):
        state = _jobs[job_id]
        state.status = "running"
        state.message = "Cargando pistas..."
        state.progress = 5

        sep_job_id = params["separation_job_id"]
        fmt = params.get("format", "wav")
        bitrate = params.get("bitrate", "320")
        bit_depth = params.get("bit_depth", "16")
        channels_cfg: list[dict] = params.get("channels", [])

        sep_dir = settings.OUTPUT_DIR / sep_job_id
        if not sep_dir.exists():
            raise FileNotFoundError(f"Separación {sep_job_id} no encontrada")

        stem_files = list(sep_dir.glob("*.wav"))
        if not stem_files:
            raise FileNotFoundError("No se encontraron pistas de separación")

        channel_map = {c["stem"]: c for c in channels_cfg}
        soloed = {c["stem"] for c in channels_cfg if c.get("solo", False)}

        active_stems = []
        for stem_path in stem_files:
            stem_name = stem_path.stem
            cfg = channel_map.get(stem_name, {})
            muted = cfg.get("muted", False)
            if soloed and stem_name not in soloed:
                muted = True
            if not muted:
                active_stems.append((stem_path, cfg))

        if not active_stems:
            raise ValueError("No hay pistas activas para exportar")

        state.message = "Mezclando pistas..."
        state.progress = 15

        mixed: Optional[np.ndarray] = None
        sample_rate: Optional[int] = None

        for i, (stem_path, cfg) in enumerate(active_stems):
            volume = float(np.clip(cfg.get("volume", 1.0), 0.0, 2.0))
            pan = float(np.clip(cfg.get("pan", 0.0), -1.0, 1.0))

            data, sr = sf.read(str(stem_path), dtype="float32")
            if sample_rate is None:
                sample_rate = sr

            if data.ndim == 1:
                data = np.column_stack([data, data])
            elif data.shape[1] == 1:
                data = np.column_stack([data[:, 0], data[:, 0]])

            data = data * volume

            angle = (pan + 1.0) / 2.0 * (np.pi / 2.0)
            data[:, 0] *= float(np.cos(angle))
            data[:, 1] *= float(np.sin(angle))

            if mixed is None:
                mixed = data.copy()
            else:
                diff = len(data) - len(mixed)
                if diff > 0:
                    mixed = np.vstack([mixed, np.zeros((diff, 2), dtype="float32")])
                elif diff < 0:
                    data = np.vstack([data, np.zeros((-diff, 2), dtype="float32")])
                mixed += data

            state.progress = 15 + int((i + 1) / len(active_stems) * 50)

        assert mixed is not None and sample_rate is not None

        peak = float(np.max(np.abs(mixed)))
        if peak > 1.0:
            mixed = mixed / peak

        state.message = "Exportando archivo..."
        state.progress = 70

        export_dir = settings.OUTPUT_DIR / "exports"
        export_dir.mkdir(parents=True, exist_ok=True)

        if fmt == "flac":
            out_path = export_dir / f"{job_id}.flac"
            sf.write(str(out_path), mixed, sample_rate, format="FLAC")
        elif fmt == "mp3":
            tmp_path = export_dir / f"{job_id}_tmp.wav"
            out_path = export_dir / f"{job_id}.mp3"
            ffmpeg_exe = require_ffmpeg_exe()
            sf.write(str(tmp_path), mixed, sample_rate, subtype="PCM_16")
            result = subprocess.run(
                [ffmpeg_exe, "-y", "-i", str(tmp_path), "-b:a", f"{bitrate}k", str(out_path)],
                capture_output=True,
                text=True,
            )
            tmp_path.unlink(missing_ok=True)
            if result.returncode != 0:
                raise RuntimeError(f"ffmpeg: {result.stderr[-300:]}")
        else:
            subtype = "PCM_24" if bit_depth == "24" else "PCM_16"
            out_path = export_dir / f"{job_id}.wav"
            sf.write(str(out_path), mixed, sample_rate, subtype=subtype)

        state.output_path = out_path
        state.filename = out_path.name
        state.progress = 100
        state.message = "Exportación completada"
        state.status = "done"


export_service = ExportService()
