import asyncio
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


class JobStatus(str, Enum):
    PENDING = "pending"
    LOADING = "loading"
    PROCESSING = "processing"
    SAVING = "saving"
    DONE = "done"
    ERROR = "error"


@dataclass
class StemTrack:
    stem: str
    filename: str
    path: str


@dataclass
class JobState:
    job_id: str
    audio_file_id: int
    status: JobStatus = JobStatus.PENDING
    progress: int = 0
    message: str = ""
    tracks: list[dict] = field(default_factory=list)
    error: Optional[str] = None


class JobManager:
    def __init__(self):
        self._jobs: dict[str, JobState] = {}
        self._queues: dict[str, list[asyncio.Queue]] = {}

    def create_job(self, job_id: str, audio_file_id: int) -> JobState:
        state = JobState(job_id=job_id, audio_file_id=audio_file_id)
        self._jobs[job_id] = state
        self._queues[job_id] = []
        return state

    def get_job(self, job_id: str) -> Optional[JobState]:
        return self._jobs.get(job_id)

    def subscribe(self, job_id: str) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        self._queues.setdefault(job_id, []).append(q)
        return q

    def unsubscribe(self, job_id: str, q: asyncio.Queue) -> None:
        if job_id in self._queues:
            try:
                self._queues[job_id].remove(q)
            except ValueError:
                pass

    async def update(self, job_id: str, **kwargs) -> None:
        job = self._jobs.get(job_id)
        if not job:
            return

        for key, value in kwargs.items():
            setattr(job, key, value)

        msg: dict = {
            "job_id": job_id,
            "status": job.status,
            "progress": job.progress,
            "message": job.message,
        }
        if job.tracks:
            msg["tracks"] = job.tracks
        if job.error:
            msg["error"] = job.error

        for q in list(self._queues.get(job_id, [])):
            await q.put(msg)


job_manager = JobManager()
