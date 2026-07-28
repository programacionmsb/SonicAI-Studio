import { useEffect, useRef, useState } from "react";

export type JobStatus =
  | "pending"
  | "loading"
  | "processing"
  | "saving"
  | "done"
  | "error"
  | "not_found";

export interface StemTrack {
  stem: string;
  label: string;
  filename: string;
  path: string;
}

export interface JobState {
  job_id: string;
  status: JobStatus;
  progress: number;
  message: string;
  tracks: StemTrack[];
  error?: string;
}

export function useJobWebSocket(jobId: string | null): JobState | null {
  const [state, setState] = useState<JobState | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!jobId) return;

    // Limpia conexión anterior
    wsRef.current?.close();

    const ws = new WebSocket(`ws://127.0.0.1:8000/ws/${jobId}`);
    wsRef.current = ws;

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === "ping") return;
        setState(data);
      } catch {}
    };

    ws.onerror = () => {
      setState((s) =>
        s ? { ...s, status: "error", error: "Error de conexión WebSocket" } : null
      );
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [jobId]);

  return state;
}
