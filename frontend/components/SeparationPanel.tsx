"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Scissors, Cpu, ChevronDown, AlertCircle, Layers } from "lucide-react";
import { startSeparation } from "@/utils/api";
import { useAppStore } from "@/store/useAppStore";
import { useJobWebSocket } from "@/hooks/useWebSocket";
import TrackCard from "./TrackCard";

const MODELS = [
  { id: "uvr_2stems",      label: "UVR Kim Vocal 2",      stems: "2 pistas", desc: "Más rápido — voces + instrumental" },
  { id: "htdemucs_2stems", label: "Voces + Instrumental", stems: "2 pistas", desc: "Alta calidad — voces + instrumental" },
  { id: "htdemucs",        label: "HT Demucs",            stems: "4 pistas", desc: "Voces, batería, bajo, otros" },
  { id: "htdemucs_6s",     label: "HT Demucs 6s",         stems: "6 pistas", desc: "Incluye guitarra y piano" },
  { id: "htdemucs_ft",     label: "HT Demucs FT",         stems: "4 pistas", desc: "Fine-tuned vocals" },
  { id: "mdx_extra",       label: "MDX Extra",            stems: "4 pistas", desc: "Alta calidad vocal" },
];

export default function SeparationPanel() {
  const { selectedFile } = useAppStore();
  const [model, setModel] = useState("uvr_2stems");
  const [useGpu, setUseGpu] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const jobState = useJobWebSocket(jobId);

  const handleStart = async () => {
    if (!selectedFile) return;
    setStarting(true);
    setStartError(null);
    setJobId(null);

    try {
      const res = await startSeparation(selectedFile.id, model, useGpu);
      setJobId(res.job_id);
    } catch (e: any) {
      setStartError(e.message);
    } finally {
      setStarting(false);
    }
  };

  const isRunning = jobState && !["done", "error"].includes(jobState.status);
  const isDone = jobState?.status === "done";
  const isError = jobState?.status === "error";

  return (
    <div className="space-y-5">
      {/* Archivo seleccionado */}
      {selectedFile ? (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-700 border border-surface-500">
          <Layers className="w-4 h-4 text-brand-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white/80 truncate">{selectedFile.original_name}</p>
            <p className="text-xs text-white/40">
              Seleccionado para separar
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-800 border border-dashed border-surface-500">
          <AlertCircle className="w-4 h-4 text-white/30 shrink-0" />
          <p className="text-sm text-white/40">
            Selecciona un archivo de la Biblioteca para separar
          </p>
        </div>
      )}

      {/* Modelo */}
      <div>
        <label className="text-xs font-semibold text-white/50 uppercase tracking-wider block mb-2">
          Modelo de IA
        </label>
        <div className="grid grid-cols-2 gap-2">
          {MODELS.map((m) => (
            <button
              key={m.id}
              onClick={() => setModel(m.id)}
              className={`
                text-left p-3 rounded-lg border transition-all
                ${model === m.id
                  ? "border-brand-500 bg-brand-500/10"
                  : "border-surface-500 bg-surface-800 hover:border-surface-400"
                }
              `}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-white/90">{m.label}</span>
                <span className="text-xs text-white/40">{m.stems}</span>
              </div>
              <p className="text-xs text-white/40 mt-0.5">{m.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* GPU toggle */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-surface-800 border border-surface-600">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-white/40" />
          <div>
            <p className="text-sm text-white/80">Usar GPU (CUDA)</p>
            <p className="text-xs text-white/40">Requiere NVIDIA con CUDA instalado</p>
          </div>
        </div>
        <button
          onClick={() => setUseGpu(!useGpu)}
          className={`
            w-10 h-5 rounded-full transition-colors relative
            ${useGpu ? "bg-brand-600" : "bg-surface-500"}
          `}
        >
          <span
            className={`
              absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow-sm
              ${useGpu ? "translate-x-5" : "translate-x-0.5"}
            `}
          />
        </button>
      </div>

      {/* Botón de inicio */}
      <button
        onClick={handleStart}
        disabled={!selectedFile || !!isRunning || starting}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2
          transition-all
          ${!selectedFile || isRunning || starting
            ? "bg-surface-700 text-white/30 cursor-not-allowed"
            : "bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30"
          }
        `}
      >
        <Scissors className="w-4 h-4" />
        {starting ? "Iniciando..." : isRunning ? "Procesando..." : "Separar pistas"}
      </button>

      {startError && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {startError}
        </p>
      )}

      {/* Progreso WebSocket */}
      <AnimatePresence>
        {jobState && !isDone && !isError && (
          <ProgressBar state={jobState} />
        )}
      </AnimatePresence>

      {/* Error de separación */}
      {isError && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400"
        >
          <AlertCircle className="w-4 h-4 inline mr-2" />
          {jobState?.error ?? "Error desconocido durante la separación"}
        </motion.div>
      )}

      {/* Pistas separadas */}
      <AnimatePresence>
        {isDone && jobState && (jobState.tracks?.length ?? 0) > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">
              Pistas separadas — {jobState.tracks?.length} pistas
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {jobState.tracks?.map((track, i) => (
                <TrackCard key={track.stem} track={track} jobId={jobId!} index={i} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProgressBar({ state }: { state: NonNullable<ReturnType<typeof useJobWebSocket>> }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="card-dark p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-white/70">{state.message}</p>
        <span className="text-sm font-mono text-brand-400">{state.progress}%</span>
      </div>

      <div className="h-2 bg-surface-600 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
          animate={{ width: `${state.progress}%` }}
          transition={{ ease: "easeOut", duration: 0.4 }}
        />
      </div>

      <p className="text-xs text-white/30 capitalize">{state.status}</p>
    </motion.div>
  );
}
