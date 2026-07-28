"use client";

import { useState, useRef, useCallback } from "react";
import { startExport, getExportJob } from "@/utils/api";

export interface ExportState {
  job_id: string;
  status: string;
  progress: number;
  message: string;
  filename: string;
  error?: string;
}

interface ExportParams {
  separationJobId: string;
  format: string;
  bitrate: string;
  bitDepth: string;
  channels: Array<{
    stem: string;
    volume: number;
    pan: number;
    muted: boolean;
    solo: boolean;
  }>;
}

export function useExport() {
  const [state, setState] = useState<ExportState | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPoll = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const run = useCallback(async (params: ExportParams) => {
    stopPoll();
    setStarting(true);
    setStartError(null);
    setState(null);

    try {
      const { job_id } = await startExport(params);
      const poll = setInterval(async () => {
        try {
          const data = await getExportJob(job_id);
          setState(data);
          if (["done", "error"].includes(data.status)) {
            clearInterval(poll);
            pollRef.current = null;
          }
        } catch {}
      }, 1000);
      pollRef.current = poll;
    } catch (e: any) {
      setStartError(e.message);
    } finally {
      setStarting(false);
    }
  }, []);

  const reset = useCallback(() => {
    stopPoll();
    setState(null);
    setStartError(null);
  }, []);

  return { state, starting, startError, run, reset };
}
