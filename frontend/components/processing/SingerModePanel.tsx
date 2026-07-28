"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic2, ArrowRight, ArrowUp, ArrowDown, Minus, AlertCircle } from "lucide-react";
import { getSingerModeRecommendation } from "@/utils/api";

const VOICE_TYPES = [
  { id: "bajo",      label: "Bajo",        sub: "Hombre grave",    range: "C2 – E4" },
  { id: "baritono",  label: "Barítono",    sub: "Hombre medio",    range: "G2 – A4" },
  { id: "tenor",     label: "Tenor",       sub: "Hombre agudo",    range: "C3 – C5" },
  { id: "contralto", label: "Contralto",   sub: "Mujer grave",     range: "F3 – F5" },
  { id: "mezzo",     label: "Mezzo",       sub: "Mujer media",     range: "A3 – A5" },
  { id: "soprano",   label: "Soprano",     sub: "Mujer aguda",     range: "C4 – C6" },
];

interface SingerModePanelProps {
  originalKeyRoot?: string;
  originalKeyScale?: string;
  averageMidi?: number;
  onApply?: (semitones: number) => void;
}

interface Recommendation {
  recommended_semitones: number;
  voice_label: string;
  voice_center_note: string;
  current_center_note: string;
  direction: string;
  label: string;
  voice_range: { low: string; high: string };
}

export default function SingerModePanel({
  originalKeyRoot,
  originalKeyScale,
  averageMidi,
  onApply,
}: SingerModePanelProps) {
  const [voiceType, setVoiceType] = useState<string | null>(null);
  const [rec, setRec] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGetRecommendation = async () => {
    if (!voiceType) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getSingerModeRecommendation({
        voiceType,
        originalKeyRoot,
        averageMidi,
      });
      setRec(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Context info */}
      {originalKeyRoot && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-surface-700 border border-surface-600 text-sm">
          <Mic2 className="w-4 h-4 text-brand-400 shrink-0" />
          <span className="text-white/60">Tonalidad detectada:</span>
          <span className="text-white font-semibold">{originalKeyRoot} {originalKeyScale}</span>
          {averageMidi && (
            <>
              <span className="text-white/30 mx-1">·</span>
              <span className="text-white/60">Nota promedio:</span>
              <span className="text-white font-mono text-xs">{averageMidi} MIDI</span>
            </>
          )}
        </div>
      )}

      {!originalKeyRoot && (
        <div className="p-3 rounded-lg bg-surface-700/50 border border-surface-600 text-xs text-white/40 flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5" />
          Para mayor precisión, analiza el audio primero (tab Análisis)
        </div>
      )}

      {/* Voice type selector */}
      <div className="card-dark p-4 space-y-3">
        <p className="text-xs text-white/40 uppercase tracking-wider">Mi tipo de voz</p>
        <div className="grid grid-cols-2 gap-2">
          {VOICE_TYPES.map((v) => (
            <button
              key={v.id}
              onClick={() => { setVoiceType(v.id); setRec(null); }}
              className={`
                text-left p-3 rounded-lg border transition-all
                ${voiceType === v.id
                  ? "bg-brand-600/20 border-brand-500/40"
                  : "bg-surface-700 border-surface-500 hover:border-surface-400"
                }
              `}
            >
              <p className={`text-sm font-semibold ${voiceType === v.id ? "text-brand-300" : "text-white/80"}`}>
                {v.label}
              </p>
              <p className="text-xs text-white/40">{v.sub}</p>
              <p className="text-xs text-white/25 font-mono mt-0.5">{v.range}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Get recommendation */}
      <button
        onClick={handleGetRecommendation}
        disabled={!voiceType || loading}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all
          ${!voiceType || loading
            ? "bg-surface-700 text-white/30 cursor-not-allowed"
            : "bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30"
          }
        `}
      >
        <Mic2 className="w-4 h-4" />
        {loading ? "Calculando..." : "Obtener recomendación"}
      </button>

      {error && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {error}
        </p>
      )}

      {/* Recommendation result */}
      <AnimatePresence>
        {rec && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            {/* Main recommendation card */}
            <div className={`
              rounded-xl border p-5 text-center space-y-3
              ${rec.recommended_semitones === 0
                ? "bg-green-500/10 border-green-500/30"
                : rec.recommended_semitones > 0
                  ? "bg-brand-500/10 border-brand-500/30"
                  : "bg-purple-500/10 border-purple-500/30"
              }
            `}>
              <div className="flex items-center justify-center gap-2 text-2xl font-black">
                {rec.recommended_semitones === 0 ? (
                  <Minus className="w-6 h-6 text-green-400" />
                ) : rec.recommended_semitones > 0 ? (
                  <ArrowUp className="w-6 h-6 text-brand-400" />
                ) : (
                  <ArrowDown className="w-6 h-6 text-purple-400" />
                )}
                <span className={
                  rec.recommended_semitones === 0 ? "text-green-300" :
                  rec.recommended_semitones > 0 ? "text-brand-300" : "text-purple-300"
                }>
                  {rec.label}
                </span>
              </div>

              <p className="text-sm text-white/60">
                Voz <span className="text-white font-medium">{rec.voice_label}</span>
                <span className="mx-2 text-white/30">·</span>
                Centro óptimo: <span className="text-white font-mono">{rec.voice_center_note}</span>
              </p>

              <p className="text-xs text-white/40">
                Rango vocal cómodo: {rec.voice_range.low} – {rec.voice_range.high}
              </p>
            </div>

            {/* Apply button */}
            {rec.recommended_semitones !== 0 && onApply && (
              <button
                onClick={() => onApply(rec.recommended_semitones)}
                className="w-full py-2.5 rounded-lg bg-surface-700 border border-surface-500 text-white/70 text-sm font-medium flex items-center justify-center gap-2 hover:bg-surface-600 transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                Aplicar recomendación en Pitch Shift
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
