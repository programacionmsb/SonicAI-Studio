"use client";

import { motion } from "framer-motion";
import type { KeyResult } from "@/hooks/useAnalysis";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const SCALE_COLORS = {
  Major: { ring: "ring-yellow-500/40", glow: "text-yellow-400", badge: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30" },
  Minor: { ring: "ring-blue-500/40",   glow: "text-blue-400",   badge: "bg-blue-500/15 text-blue-300 border-blue-500/30" },
};

export default function KeyDisplay({ keyData }: { keyData: KeyResult }) {
  const colors = SCALE_COLORS[keyData.scale as keyof typeof SCALE_COLORS] ?? SCALE_COLORS.Major;
  const confColor =
    keyData.confidence >= 80 ? "text-green-400" :
    keyData.confidence >= 60 ? "text-yellow-400" : "text-red-400";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark p-5"
    >
      <p className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-4">
        Tonalidad
      </p>

      {/* Key pill */}
      <div className="flex items-center gap-4 mb-4">
        <div
          className={`
            w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0
            bg-surface-700 ring-2 ${colors.ring}
          `}
        >
          <span className={`text-3xl font-black ${colors.glow}`}>
            {keyData.display_root}
          </span>
          <span className="text-xs text-white/50 mt-0.5">{keyData.scale}</span>
        </div>

        <div className="space-y-2">
          <div>
            <p className="text-xl font-bold text-white">{keyData.full_name}</p>
          </div>

          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium ${colors.badge}`}>
            {keyData.scale === "Major" ? "Escala Mayor" : "Escala Menor"}
          </span>

          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 bg-surface-600 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${keyData.confidence >= 70 ? "bg-green-500" : keyData.confidence >= 50 ? "bg-yellow-500" : "bg-red-500"}`}
                initial={{ width: 0 }}
                animate={{ width: `${keyData.confidence}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
            <span className={`text-xs font-mono ${confColor}`}>
              {keyData.confidence}%
            </span>
          </div>
        </div>
      </div>

      {/* Chroma profile mini-bars */}
      {keyData.chroma_profile && (
        <div>
          <p className="text-xs text-white/30 mb-2">Perfil cromático</p>
          <div className="flex items-end gap-1 h-8">
            {keyData.chroma_profile.map((val, i) => {
              const norm = val / Math.max(...keyData.chroma_profile);
              const isRoot = NOTE_NAMES[i] === keyData.root;
              return (
                <div key={i} className="flex flex-col items-center gap-0.5 flex-1">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ delay: i * 0.03, duration: 0.4 }}
                    style={{ height: `${norm * 100}%`, originY: 1 }}
                    className={`w-full rounded-sm ${isRoot ? colors.glow.replace("text-", "bg-") : "bg-white/20"}`}
                  />
                  <span className="text-[8px] text-white/20">{NOTE_NAMES[i]}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
