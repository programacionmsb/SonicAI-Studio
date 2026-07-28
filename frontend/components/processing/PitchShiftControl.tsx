"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, ArrowDown, Play, Download, AlertCircle, RotateCcw } from "lucide-react";
import { useProcessing } from "@/hooks/useProcessing";
import { usePlayerStore } from "@/store/usePlayerStore";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function transposeNote(root: string, semitones: number): string {
  const clean = root.replace(/b$/, "").replace("Db","C#").replace("Eb","D#")
    .replace("Gb","F#").replace("Ab","G#").replace("Bb","A#");
  const idx = NOTE_NAMES.indexOf(clean);
  if (idx === -1) return root;
  return NOTE_NAMES[((idx + semitones) % 12 + 12) % 12];
}

interface PitchShiftControlProps {
  audioFileId?: number;
  separationJobId?: string;
  stem?: string;
  sourceLabel: string;
  originalKeyRoot?: string;
  originalKeyScale?: string;
  onApplySemitones?: (st: number) => void;
  externalSemitones?: number | null;
}

export default function PitchShiftControl({
  audioFileId,
  separationJobId,
  stem,
  sourceLabel,
  originalKeyRoot,
  originalKeyScale,
  onApplySemitones,
  externalSemitones,
}: PitchShiftControlProps) {
  const [semitones, setSemitones] = useState(externalSemitones ?? 0);
  const { state, starting, startError, run, reset } = useProcessing();
  const { loadTrack } = usePlayerStore();

  const newRoot = originalKeyRoot ? transposeNote(originalKeyRoot, semitones) : null;
  const isRunning = state && !["done", "error"].includes(state.status);
  const isDone = state?.status === "done";

  const handleApply = () => {
    run({
      audioFileId,
      separationJobId,
      stem,
      sourceLabel,
      operation: "pitch_shift",
      semitones,
    });
  };

  const handleLoadResult = () => {
    if (!state?.job_id) return;
    loadTrack({
      url: `http://127.0.0.1:8000/api/v1/processing/${state.job_id}/stream`,
      title: `${sourceLabel} (${semitones > 0 ? "+" : ""}${semitones} st)`,
      label: "Pitch Shift",
    });
  };

  return (
    <div className="space-y-5">
      {/* Key display */}
      {originalKeyRoot && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-700 border border-surface-600">
          <div className="text-center px-3">
            <p className="text-xs text-white/40 mb-0.5">Original</p>
            <p className="text-lg font-bold text-white font-mono">
              {originalKeyRoot} <span className="text-white/50 text-sm">{originalKeyScale}</span>
            </p>
          </div>
          <div className="flex-1 h-px bg-surface-500 relative">
            {semitones !== 0 && (
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center">
                <span className="text-xs font-mono bg-surface-700 px-1 text-brand-400">
                  {semitones > 0 ? `+${semitones}` : semitones} st
                </span>
              </div>
            )}
          </div>
          <div className="text-center px-3">
            <p className="text-xs text-white/40 mb-0.5">Nueva</p>
            <p className={`text-lg font-bold font-mono ${semitones !== 0 ? "text-brand-300" : "text-white/40"}`}>
              {newRoot ?? "—"} <span className="text-white/50 text-sm">{originalKeyScale}</span>
            </p>
          </div>
        </div>
      )}

      {/* Semitone slider */}
      <div className="card-dark p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-white/40 uppercase tracking-wider">Semitonos</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSemitones(Math.max(-12, semitones - 1))}
              className="w-6 h-6 rounded-md bg-surface-600 hover:bg-surface-500 flex items-center justify-center"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <span className={`text-xl font-bold font-mono w-12 text-center ${
              semitones > 0 ? "text-brand-300" : semitones < 0 ? "text-purple-300" : "text-white/50"
            }`}>
              {semitones > 0 ? `+${semitones}` : semitones}
            </span>
            <button
              onClick={() => setSemitones(Math.min(12, semitones + 1))}
              className="w-6 h-6 rounded-md bg-surface-600 hover:bg-surface-500 flex items-center justify-center"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
          </div>
        </div>

        <input
          type="range"
          min={-12}
          max={12}
          step={1}
          value={semitones}
          onChange={(e) => setSemitones(parseInt(e.target.value))}
          className="w-full h-2 accent-brand-500 cursor-pointer"
        />

        {/* Semitone labels */}
        <div className="flex justify-between text-[10px] text-white/25 font-mono px-0.5">
          {[-12, -6, 0, 6, 12].map((n) => (
            <span key={n} className={semitones === n ? "text-brand-400" : ""}>
              {n > 0 ? `+${n}` : n}
            </span>
          ))}
        </div>

        <button
          onClick={() => setSemitones(0)}
          className="text-xs text-white/30 hover:text-white/60 flex items-center gap-1 transition-colors"
        >
          <RotateCcw className="w-3 h-3" /> Restablecer a 0
        </button>
      </div>

      {/* Apply button */}
      <button
        onClick={handleApply}
        disabled={semitones === 0 || !!isRunning || starting}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all
          ${semitones === 0 || isRunning || starting
            ? "bg-surface-700 text-white/30 cursor-not-allowed"
            : "bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30"
          }
        `}
      >
        {starting ? "Iniciando..." : isRunning ? "Procesando..." : `Aplicar pitch shift (${semitones > 0 ? "+" : ""}${semitones} semitonos)`}
      </button>

      {startError && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {startError}
        </p>
      )}

      {/* Progress */}
      <AnimatePresence>
        {isRunning && state && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="card-dark p-4 space-y-3"
          >
            <div className="flex justify-between text-sm">
              <span className="text-white/60">{state.message}</span>
              <span className="font-mono text-brand-400">{state.progress}%</span>
            </div>
            <div className="h-2 bg-surface-600 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
                animate={{ width: `${state.progress}%` }}
                transition={{ ease: "easeOut", duration: 0.4 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result */}
      {isDone && state && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex gap-2"
        >
          <button
            onClick={handleLoadResult}
            className="flex-1 py-2.5 rounded-lg bg-brand-600/20 border border-brand-500/30 text-brand-300 text-sm font-medium flex items-center justify-center gap-2 hover:bg-brand-600/30 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" /> Escuchar resultado
          </button>
          <a
            href={`http://127.0.0.1:8000/api/v1/processing/${state.job_id}/download`}
            download
            className="flex-1 py-2.5 rounded-lg bg-surface-700 border border-surface-500 text-white/60 text-sm font-medium flex items-center justify-center gap-2 hover:bg-surface-600 transition-colors"
          >
            <Download className="w-4 h-4" /> Descargar WAV
          </a>
        </motion.div>
      )}
    </div>
  );
}
