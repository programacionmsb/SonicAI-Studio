import axios from "axios";

export const api = axios.create({
  baseURL: "/api/v1",
  timeout: 120_000,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.detail ?? err.response?.data?.error ?? err.message;
    return Promise.reject(new Error(message));
  }
);

export async function uploadAudio(file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post("/audio/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function listAudioFiles() {
  const { data } = await api.get("/audio/");
  return data;
}

export async function deleteAudioFile(id: number) {
  const { data } = await api.delete(`/audio/${id}`);
  return data;
}

export function getStreamUrl(id: number) {
  return `/api/v1/audio/${id}/stream`;
}

// --- Separation ---

export async function startSeparation(
  audioFileId: number,
  model: string,
  useGpu: boolean
) {
  const { data } = await api.post("/separation/start", {
    audio_file_id: audioFileId,
    model,
    use_gpu: useGpu,
  });
  return data;
}

export async function getSeparationJob(jobId: string) {
  const { data } = await api.get(`/separation/${jobId}`);
  return data;
}

export async function listSeparationModels() {
  const { data } = await api.get("/separation/models");
  return data;
}

export function getStemStreamUrl(jobId: string, stem: string) {
  return `http://127.0.0.1:8000/api/v1/separation/${jobId}/tracks/${stem}/stream`;
}

export function getStemDownloadUrl(jobId: string, stem: string) {
  return `http://127.0.0.1:8000/api/v1/separation/${jobId}/tracks/${stem}/download`;
}

// --- Analysis ---

interface AnalysisStartParams {
  audioFileId?: number;
  separationJobId?: string;
  stem?: string;
  sourceLabel: string;
}

export async function startAnalysis(params: AnalysisStartParams) {
  const { data } = await api.post("/analysis/start", {
    audio_file_id: params.audioFileId ?? null,
    separation_job_id: params.separationJobId ?? null,
    stem: params.stem ?? null,
    source_label: params.sourceLabel,
  });
  return data;
}

export async function getAnalysisResult(analysisId: string) {
  const { data } = await api.get(`/analysis/${analysisId}`);
  return data;
}

// --- Processing ---

interface ProcessingParams {
  audioFileId?: number;
  separationJobId?: string;
  stem?: string;
  sourceLabel: string;
  operation: "pitch_shift" | "time_stretch";
  semitones?: number;
  rate?: number;
}

export async function startProcessing(params: ProcessingParams) {
  const { data } = await api.post("/processing/start", {
    audio_file_id: params.audioFileId ?? null,
    separation_job_id: params.separationJobId ?? null,
    stem: params.stem ?? null,
    source_label: params.sourceLabel,
    operation: params.operation,
    semitones: params.semitones ?? null,
    rate: params.rate ?? null,
  });
  return data;
}

export async function getProcessingJob(jobId: string) {
  const { data } = await api.get(`/processing/${jobId}`);
  return data;
}

interface SingerModeParams {
  voiceType: string;
  originalKeyRoot?: string;
  averageMidi?: number;
}

export async function getSingerModeRecommendation(params: SingerModeParams) {
  const { data } = await api.post("/processing/singer-mode", {
    voice_type: params.voiceType,
    original_key_root: params.originalKeyRoot ?? null,
    average_midi: params.averageMidi ?? null,
  });
  return data;
}

// --- Export ---

interface ChannelConfig {
  stem: string;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
}

interface ExportParams {
  separationJobId: string;
  format: string;
  bitrate: string;
  bitDepth: string;
  channels: ChannelConfig[];
}

export async function startExport(params: ExportParams) {
  const { data } = await api.post("/export/start", {
    separation_job_id: params.separationJobId,
    format: params.format,
    bitrate: params.bitrate,
    bit_depth: params.bitDepth,
    channels: params.channels,
  });
  return data;
}

export async function getExportJob(jobId: string) {
  const { data } = await api.get(`/export/${jobId}`);
  return data;
}

// --- History ---

export async function getHistory(limit = 40) {
  const { data } = await api.get("/history/", { params: { limit } });
  return data;
}

// --- Settings ---

export async function getSettings() {
  const { data } = await api.get("/settings/");
  return data;
}

export async function patchSetting(path: string, value: unknown) {
  const { data } = await api.patch("/settings/", { path, value });
  return data;
}
