from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel


class AudioFileResponse(BaseModel):
    id: int
    filename: str
    original_name: str
    format: str
    size_bytes: int
    duration_seconds: Optional[float]
    sample_rate: Optional[int]
    bitrate: Optional[int]
    channels: Optional[int]
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class AudioMetadata(BaseModel):
    duration_seconds: Optional[float] = None
    sample_rate: Optional[int] = None
    bitrate: Optional[int] = None
    channels: Optional[int] = None
    format: Optional[str] = None


class UploadResponse(BaseModel):
    success: bool
    message: str
    file: Optional[AudioFileResponse] = None


class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    detail: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    version: str
    message: str


# --- Separation ---

class SeparationStartRequest(BaseModel):
    audio_file_id: int
    model: Optional[str] = None
    use_gpu: Optional[bool] = None


class SeparationStartResponse(BaseModel):
    success: bool
    job_id: str
    message: str


class SeparationJobResponse(BaseModel):
    job_id: str
    status: str
    progress: int
    message: str
    tracks: list[dict[str, Any]] = []
    error: Optional[str] = None


# --- Analysis ---

class AnalysisStartRequest(BaseModel):
    audio_file_id: Optional[int] = None
    separation_job_id: Optional[str] = None
    stem: Optional[str] = None
    source_label: Optional[str] = None


class AnalysisStartResponse(BaseModel):
    success: bool
    analysis_id: str
    message: str


class AnalysisResultResponse(BaseModel):
    analysis_id: str
    status: str
    progress: int
    message: str
    source_label: str
    key: Optional[dict[str, Any]] = None
    notes: Optional[dict[str, Any]] = None
    chords: list[dict[str, Any]] = []
    error: Optional[str] = None


# --- Processing ---

class ProcessingStartRequest(BaseModel):
    audio_file_id: Optional[int] = None
    separation_job_id: Optional[str] = None
    stem: Optional[str] = None
    source_label: Optional[str] = None
    operation: str                      # "pitch_shift" | "time_stretch"
    semitones: Optional[float] = None   # para pitch_shift
    rate: Optional[float] = None        # para time_stretch


class ProcessingStartResponse(BaseModel):
    success: bool
    job_id: str
    message: str


class ProcessingJobResponse(BaseModel):
    job_id: str
    operation: str
    source_label: str
    status: str
    progress: int
    message: str
    result_path: Optional[str] = None
    error: Optional[str] = None


class SingerModeRequest(BaseModel):
    voice_type: str
    original_key_root: Optional[str] = None
    average_midi: Optional[int] = None


class SingerModeResponse(BaseModel):
    recommended_semitones: int
    voice_type: str
    voice_label: str
    voice_center_note: str
    current_center_note: str
    direction: str
    label: str
    voice_range: dict[str, str]


# --- Export ---

class ChannelConfig(BaseModel):
    stem: str
    volume: float = 1.0
    pan: float = 0.0
    muted: bool = False
    solo: bool = False


class ExportStartRequest(BaseModel):
    separation_job_id: str
    format: str = "wav"       # "wav" | "flac" | "mp3"
    bitrate: str = "320"      # MP3: "128" | "192" | "256" | "320"
    bit_depth: str = "16"     # WAV/FLAC: "16" | "24"
    channels: list[ChannelConfig] = []


class ExportStartResponse(BaseModel):
    success: bool
    job_id: str
    message: str


class ExportJobResponse(BaseModel):
    job_id: str
    status: str
    progress: int
    message: str
    filename: str = ""
    error: Optional[str] = None
