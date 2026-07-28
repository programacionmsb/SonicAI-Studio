"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Music2, Layers, AlertCircle, ArrowLeftRight, Clock, Mic2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import PitchShiftControl from "./PitchShiftControl";
import TimeStretchControl from "./TimeStretchControl";
import SingerModePanel from "./SingerModePanel";

type ProcessTab = "pitch" | "stretch" | "singer";
type SourceMode = "original" | "stem";

const PROCESS_TABS: { id: ProcessTab; label: string; icon: React.ReactNode }[] = [
  { id: "pitch",   label: "Pitch Shift",   icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
  { id: "stretch", label: "Time Stretch",  icon: <Clock className="w-3.5 h-3.5" /> },
  { id: "singer",  label: "Modo Cantante", icon: <Mic2 className="w-3.5 h-3.5" /> },
];

export default function ProcessingPanel() {
  const { selectedFile } = useAppStore();
  const [processTab, setProcessTab] = useState<ProcessTab>("pitch");
  const [sourceMode, setSourceMode] = useState<SourceMode>("original");
  const [stem, setStem] = useState("vocals");
  const [jobId, setJobId] = useState("");
  const [singerSemitones, setSingerSemitones] = useState<number | null>(null);

  const sourceReady =
    sourceMode === "original" ? !!selectedFile : !!(jobId && stem);

  const commonProps = sourceMode === "original"
    ? {
        audioFileId: selectedFile?.id,
        sourceLabel: selectedFile?.original_name ?? "",
        originalDuration: selectedFile?.duration_seconds,
      }
    : {
        separationJobId: jobId,
        stem,
        sourceLabel: `${stem.charAt(0).toUpperCase() + stem.slice(1)} (separado)`,
        originalDuration: undefined,
      };

  return (
    <div className="space-y-5">
      {/* Source selector */}
      <div className="card-dark p-4 space-y-3">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-widest">
          Fuente de audio
        </p>

        <div className="flex gap-2">
          <SourceBtn active={sourceMode === "original"} onClick={() => setSourceMode("original")} icon={<Music2 className="w-4 h-4" />}>
            Archivo original
          </SourceBtn>
          <SourceBtn active={sourceMode === "stem"} onClick={() => setSourceMode("stem")} icon={<Layers className="w-4 h-4" />}>
            Pista separada
          </SourceBtn>
        </div>

        {sourceMode === "original" ? (
          selectedFile ? (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-surface-700 border border-surface-500">
              <Music2 className="w-4 h-4 text-brand-400 shrink-0" />
              <span className="text-sm text-white/80 truncate">{selectedFile.original_name}</span>
            </div>
          ) : (
            <p className="text-sm text-white/30 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> Selecciona un archivo en Biblioteca
            </p>
          )
        ) : (
          <div className="space-y-2">
            <input
              value={jobId}
              onChange={(e) => setJobId(e.target.value.trim())}
              placeholder="Job ID de separación..."
              className="w-full bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-sm text-white/80 placeholder-white/20 focus:outline-none focus:border-brand-500 font-mono"
            />
            <div className="flex gap-2 flex-wrap">
              {["vocals","drums","bass","other","guitar","piano"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStem(s)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                    stem === s
                      ? "bg-brand-600/20 border-brand-500/40 text-brand-300"
                      : "bg-surface-700 border-surface-500 text-white/50 hover:border-surface-400"
                  }`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Process tabs */}
      <div className="flex gap-1 p-1 bg-surface-800 border border-surface-600 rounded-xl">
        {PROCESS_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setProcessTab(t.id)}
            className={`
              flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all
              ${processTab === t.id
                ? "bg-brand-600 text-white shadow"
                : "text-white/50 hover:text-white/80"
              }
            `}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {!sourceReady ? (
        <div className="py-8 flex flex-col items-center gap-2 text-white/30">
          <AlertCircle className="w-8 h-8" />
          <p className="text-sm">Selecciona una fuente de audio para continuar</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {processTab === "pitch" && (
            <motion.div key="pitch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <PitchShiftControl
                {...commonProps}
                externalSemitones={singerSemitones}
                onApplySemitones={(st) => setSingerSemitones(st)}
              />
            </motion.div>
          )}

          {processTab === "stretch" && (
            <motion.div key="stretch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <TimeStretchControl {...commonProps} />
            </motion.div>
          )}

          {processTab === "singer" && (
            <motion.div key="singer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <SingerModePanel
                onApply={(st) => {
                  setSingerSemitones(st);
                  setProcessTab("pitch");
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

function SourceBtn({
  active, onClick, icon, children,
}: {
  active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
        active
          ? "bg-brand-600/20 border-brand-500/40 text-brand-300"
          : "bg-surface-800 border-surface-600 text-white/50 hover:border-surface-400"
      }`}
    >
      {icon}{children}
    </button>
  );
}
