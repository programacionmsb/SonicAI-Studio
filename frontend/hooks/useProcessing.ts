import { useState, useEffect, useRef, useCallback } from "react";
import { startProcessing, getProcessingJob } from "@/utils/api";

export interface ProcessingState {
  job_id: string;
  operation: string;
  source_label: string;
  status: "pending" | "processing" | "done" | "error";
  progress: number;
  message: string;
  result_path: string | null;
  error?: string;
}

interface StartParams {
  audioFileId?: number;
  separationJobId?: string;
  stem?: string;
  sourceLabel: string;
  operation: "pitch_shift" | "time_stretch";
  semitones?: number;
  rate?: number;
}

export function useProcessing() {
  const [state, setState] = useState<ProcessingState | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (jobId: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const data = await getProcessingJob(jobId);
          setState(data);
          if (data.status === "done" || data.status === "error") stopPolling();
        } catch {}
      }, 1200);
    },
    [stopPolling]
  );

  const run = useCallback(
    async (params: StartParams) => {
      setStarting(true);
      setStartError(null);
      setState(null);
      stopPolling();
      try {
        const res = await startProcessing(params);
        setState({
          job_id: res.job_id,
          operation: params.operation,
          source_label: params.sourceLabel,
          status: "pending",
          progress: 0,
          message: "Iniciando...",
          result_path: null,
        });
        startPolling(res.job_id);
      } catch (e: any) {
        setStartError(e.message);
      } finally {
        setStarting(false);
      }
    },
    [startPolling, stopPolling]
  );

  const reset = useCallback(() => {
    stopPolling();
    setState(null);
    setStartError(null);
  }, [stopPolling]);

  useEffect(() => () => stopPolling(), [stopPolling]);

  return { state, starting, startError, run, reset };
}
