"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Download, AlertCircle, Clock } from "lucide-react";
import { useProcessing } from "@/hooks/useProcessing";
import { usePlayerStore } from "@/store/usePlayerStore";

const PRESET_RATES = [
  { label: "0.5×", value: 0.5, desc: "Mitad de velocidad" },
  { label: "0.75×", value: 0.75, desc: "Más lento" },
  { label: "1×", value: 1.0, desc: "Original" },
  { label: "1.25×", value: 1.25, desc: "Más rápido" },
  { label: "1.5×", value: 1.5, desc: "Rápido" },
  { label: "2×", value: 2.0, desc: "Doble velocidad" },
];

function fmtDuration(s: number | null) {
  if (!s) return "--:--";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

interface TimeStretchControlProps {
  audioFileId?: number;
  separationJobId?: string;
  stem?: string;
  sourceLabel: string;
  originalDuration?: number | null;
}

export default function TimeStretchControl({
  audioFileId,
  separationJobId,
  stem,
  sourceLabel,
  originalDuration,
}: TimeStretchControlProps) {
  const [rate, setRate] = useState(1.0);
  const { state, starting, startError, run } = useProcessing();
  const { loadTrack } = usePlayerStore();

  const newDuration = originalDuration ? originalDuration / rate : null;
  const isRunning = state && !["done", "error"].includes(state.status);
  const isDone = state?.status === "done";

  const handleApply = () => {
    run({
      audioFileId,
      separationJobId,
      stem,
      sourceLabel,
      operation: "time_stretch",
      rate,
    });
  };

  const handleLoadResult = () => {
    if (!state?.job_id) return;
    loadTrack({
      url: `http://127.0.0.1:8000/api/v1/processing/${state.job_id}/stream`,
      title: `${sourceLabel} (${rate}×)`,
      label: "Time Stretch",
    });
  };

  return (
    <div className="space-y-5">
      {/* Duration preview */}
      {originalDuration !== undefined && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-700 border border-surface-600">
          <div className="text-center px-3">
            <p className="text-xs text-white/40 mb-0.5">Duración original</p>
            <p className="text-lg font-bold text-white font-mono">{fmtDuration(originalDuration ?? null)}</p>
          </div>
          <div className="flex-1 h-px bg-surface-500 relative">
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center">
              <span className="text-xs font-mono bg-surface-700 px-1 text-brand-400">{rate}×</span>
            </div>
          </div>
          <div className="text-center px-3">
            <p className="text-xs text-white/40 mb-0.5">Nueva duración</p>
            <p className={`text-lg font-bold font-mono ${rate !== 1 ? "text-brand-300" : "text-white/40"}`}>
              {fmtDuration(newDuration)}
            </p>
          </div>
        </div>
      )}

      {/* Rate presets */}
      <div className="card-dark p-4 space-y-4">
        <span className="text-xs text-white/40 uppercase tracking-wider">Velocidad</span>
        <div className="grid grid-cols-3 gap-2">
          {PRESET_RATES.map((p) => (
            <button
              key={p.value}
              onClick={() => setRate(p.value)}
              className={`
                p-3 rounded-lg border text-left transition-all
                ${rate === p.value
                  ? "bg-brand-600/20 border-brand-500/40"
                  : "bg-surface-700 border-surface-500 hover:border-surface-400"
                }
              `}
            >
              <p className={`text-base font-bold font-mono ${rate === p.value ? "text-brand-300" : "text-white/80"}`}>
                {p.label}
              </p>
              <p className="text-xs text-white/40 mt-0.5">{p.desc}</p>
            </button>
          ))}
        </div>

        {/* Fine control slider */}
        <div className="pt-1">
          <div className="flex justify-between text-xs text-white/40 mb-1">
            <span>Control fino</span>
            <span className="font-mono text-brand-400">{rate.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.05}
            value={rate}
            onChange={(e) => setRate(parseFloat(parseFloat(e.target.value).toFixed(2)))}
            className="w-full h-2 accent-brand-500 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-white/20 mt-1">
            <span>0.5× (lento)</span>
            <span>1× (original)</span>
            <span>2× (rápido)</span>
          </div>
        </div>
      </div>

      {/* Apply */}
      <button
        onClick={handleApply}
        disabled={rate === 1.0 || !!isRunning || starting}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all
          ${rate === 1.0 || isRunning || starting
            ? "bg-surface-700 text-white/30 cursor-not-allowed"
            : "bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30"
          }
        `}
      >
        <Clock className="w-4 h-4" />
        {starting ? "Iniciando..." : isRunning ? "Procesando..." : `Aplicar ×${rate} (sin cambiar tono)`}
      </button>

      {startError && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {startError}
        </p>
      )}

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
