import { useState, useEffect, useRef, useCallback } from "react";
import { startAnalysis, getAnalysisResult } from "@/utils/api";

export interface KeyResult {
  root: string;
  display_root: string;
  scale: string;
  confidence: number;
  full_name: string;
  chroma_profile: number[];
}

export interface NoteEntry {
  note: string;
  midi: number;
  freq_hz: number;
}

export interface NotesResult {
  lowest: NoteEntry | null;
  highest: NoteEntry | null;
  average: NoteEntry | null;
  main_note: string | null;
  range_label: string;
  range_semitones: number;
  detected_count: number;
  top_notes: { note: string; count: number }[];
  time_series: { time: number; freq: number; note: string }[];
}

export interface ChordEntry {
  time: number;
  chord: string;
  confidence: number;
}

export interface AnalysisState {
  analysis_id: string;
  status: "pending" | "processing" | "done" | "error";
  progress: number;
  message: string;
  source_label: string;
  key: KeyResult | null;
  notes: NotesResult | null;
  chords: ChordEntry[];
  error?: string;
}

interface StartParams {
  audioFileId?: number;
  separationJobId?: string;
  stem?: string;
  sourceLabel: string;
}

export function useAnalysis() {
  const [state, setState] = useState<AnalysisState | null>(null);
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
    (analysisId: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const data = await getAnalysisResult(analysisId);
          setState(data);
          if (data.status === "done" || data.status === "error") {
            stopPolling();
          }
        } catch {}
      }, 1500);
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
        const res = await startAnalysis(params);
        setState({
          analysis_id: res.analysis_id,
          status: "pending",
          progress: 0,
          message: "Iniciando...",
          source_label: params.sourceLabel,
          key: null,
          notes: null,
          chords: [],
        });
        startPolling(res.analysis_id);
      } catch (e: any) {
        setStartError(e.message);
      } finally {
        setStarting(false);
      }
    },
    [startPolling, stopPolling]
  );

  useEffect(() => () => stopPolling(), [stopPolling]);

  return { state, starting, startError, run };
}
