"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart2, Layers, Music2, AlertCircle, Sparkles } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useAnalysis } from "@/hooks/useAnalysis";
import { usePlayerStore } from "@/store/usePlayerStore";
import KeyDisplay from "./KeyDisplay";
import NoteDisplay from "./NoteDisplay";
import ChordTimeline from "./ChordTimeline";

type SourceMode = "original" | "stem";

const STEMS = [
  { id: "vocals", label: "Vocals" },
  { id: "drums",  label: "Drums"  },
  { id: "bass",   label: "Bass"   },
  { id: "other",  label: "Other"  },
  { id: "guitar", label: "Guitar" },
  { id: "piano",  label: "Piano"  },
];

export default function AnalysisPanel() {
  const { selectedFile } = useAppStore();
  const { duration } = usePlayerStore();
  const [mode, setMode] = useState<SourceMode>("original");
  const [stem, setStem] = useState("vocals");
  const [jobId, setJobId] = useState("");
  const { state, starting, startError, run } = useAnalysis();

  const isRunning = state && !["done", "error"].includes(state.status);
  const isDone = state?.status === "done";

  const handleStart = () => {
    if (mode === "original" && selectedFile) {
      run({
        audioFileId: selectedFile.id,
        sourceLabel: selectedFile.original_name,
      });
    } else if (mode === "stem" && jobId) {
      run({
        separationJobId: jobId,
        stem,
        sourceLabel: `${stem.charAt(0).toUpperCase() + stem.slice(1)} (separado)`,
      });
    }
  };

  const canStart = mode === "original" ? !!selectedFile : !!jobId;

  return (
    <div className="space-y-5">
      {/* Source selector */}
      <div className="card-dark p-4 space-y-4">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-widest">
          Fuente de audio
        </p>

        <div className="flex gap-2">
          <ModeBtn active={mode === "original"} onClick={() => setMode("original")} icon={<Music2 className="w-4 h-4" />}>
            Archivo original
          </ModeBtn>
          <ModeBtn active={mode === "stem"} onClick={() => setMode("stem")} icon={<Layers className="w-4 h-4" />}>
            Pista separada
          </ModeBtn>
        </div>

        {mode === "original" ? (
          selectedFile ? (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-surface-700 border border-surface-500">
              <Music2 className="w-4 h-4 text-brand-400 shrink-0" />
              <span className="text-sm text-white/80 truncate">{selectedFile.original_name}</span>
            </div>
          ) : (
            <p className="text-sm text-white/30 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Selecciona un archivo en Biblioteca
            </p>
          )
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-xs text-white/40 block mb-1">Job ID de separación</label>
              <input
                value={jobId}
                onChange={(e) => setJobId(e.target.value.trim())}
                placeholder="Pega el job_id de la separación..."
                className="w-full bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-sm text-white/80 placeholder-white/20 focus:outline-none focus:border-brand-500 transition-colors font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-white/40 block mb-1">Pista</label>
              <div className="flex gap-2 flex-wrap">
                {STEMS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setStem(s.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                      stem === s.id
                        ? "bg-brand-600/20 border-brand-500/40 text-brand-300"
                        : "bg-surface-700 border-surface-500 text-white/50 hover:border-surface-400"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Analyze button */}
      <button
        onClick={handleStart}
        disabled={!canStart || !!isRunning || starting}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all
          ${!canStart || isRunning || starting
            ? "bg-surface-700 text-white/30 cursor-not-allowed"
            : "bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30"
          }
        `}
      >
        <Sparkles className="w-4 h-4" />
        {starting ? "Iniciando..." : isRunning ? "Analizando..." : "Analizar audio"}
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
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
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
                transition={{ ease: "easeOut", duration: 0.5 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error */}
      {state?.status === "error" && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400">
          <AlertCircle className="w-4 h-4 inline mr-2" />
          {state.error ?? "Error desconocido durante el análisis"}
        </div>
      )}

      {/* Results */}
      <AnimatePresence>
        {isDone && state && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <div className="flex items-center gap-2 py-1">
              <BarChart2 className="w-4 h-4 text-brand-400" />
              <p className="text-sm font-semibold text-white/70">
                Resultados: <span className="text-white">{state.source_label}</span>
              </p>
            </div>

            {state.key && <KeyDisplay keyData={state.key} />}
            {state.notes && <NoteDisplay notes={state.notes} />}
            {state.chords.length > 0 && (
              <ChordTimeline chords={state.chords} duration={duration} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ModeBtn({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-all
        ${active
          ? "bg-brand-600/20 border-brand-500/40 text-brand-300"
          : "bg-surface-800 border-surface-600 text-white/50 hover:border-surface-400"
        }
      `}
    >
      {icon}
      {children}
    </button>
  );
}
