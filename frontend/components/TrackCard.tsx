"use client";

import { motion } from "framer-motion";
import { Play, Download, Radio } from "lucide-react";
import type { StemTrack } from "@/hooks/useWebSocket";
import { usePlayerStore } from "@/store/usePlayerStore";

const STEM_COLORS: Record<string, { bg: string; border: string; dot: string; glow: string }> = {
  vocals:  { bg: "bg-purple-500/10", border: "border-purple-500/30", dot: "bg-purple-400", glow: "shadow-purple-900/40" },
  drums:   { bg: "bg-orange-500/10", border: "border-orange-500/30", dot: "bg-orange-400", glow: "shadow-orange-900/40" },
  bass:    { bg: "bg-blue-500/10",   border: "border-blue-500/30",   dot: "bg-blue-400",   glow: "shadow-blue-900/40"   },
  other:   { bg: "bg-green-500/10",  border: "border-green-500/30",  dot: "bg-green-400",  glow: "shadow-green-900/40"  },
  guitar:  { bg: "bg-yellow-500/10", border: "border-yellow-500/30", dot: "bg-yellow-400", glow: "shadow-yellow-900/40" },
  piano:   { bg: "bg-cyan-500/10",   border: "border-cyan-500/30",   dot: "bg-cyan-400",   glow: "shadow-cyan-900/40"   },
};

const DEFAULT_COLORS = {
  bg: "bg-white/5", border: "border-white/10", dot: "bg-white/40", glow: "shadow-black/40",
};

interface TrackCardProps {
  track: StemTrack;
  jobId: string;
  index: number;
}

export default function TrackCard({ track, jobId, index }: TrackCardProps) {
  const { loadTrack, track: playerTrack, isPlaying } = usePlayerStore();

  const colors = STEM_COLORS[track.stem] ?? DEFAULT_COLORS;
  const streamUrl = `http://127.0.0.1:8000/api/v1/separation/${jobId}/tracks/${track.stem}/stream`;
  const downloadUrl = `http://127.0.0.1:8000/api/v1/separation/${jobId}/tracks/${track.stem}/download`;

  const isActive = playerTrack?.url === streamUrl;

  const handleLoad = () => {
    loadTrack({
      url: streamUrl,
      title: track.label,
      label: track.label,
      stemColor: track.stem,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      className={`
        rounded-xl border p-4 transition-all
        ${colors.bg} ${colors.border}
        ${isActive ? `ring-1 ring-white/20 shadow-lg ${colors.glow}` : ""}
      `}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${colors.dot}`} />
          <span className="text-sm font-semibold text-white/90">{track.label}</span>
          {isActive && isPlaying && (
            <motion.span
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ repeat: Infinity, duration: 1.2 }}
              className="flex items-center gap-1 text-xs text-brand-400"
            >
              <Radio className="w-3 h-3" />
              Reproduciendo
            </motion.span>
          )}
        </div>
        <a
          href={downloadUrl}
          download={`${track.stem}.wav`}
          onClick={(e) => e.stopPropagation()}
          className="p-1.5 rounded-lg text-white/30 hover:text-white/70 hover:bg-white/10 transition-all"
          title="Descargar pista WAV"
        >
          <Download className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Load in player button */}
      <button
        onClick={handleLoad}
        className={`
          w-full py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2
          transition-all
          ${isActive
            ? "bg-white/10 text-white/70 border border-white/10"
            : "bg-white/5 hover:bg-white/10 text-white/50 hover:text-white/80 border border-white/5 hover:border-white/15"
          }
        `}
      >
        <Play className={`w-3 h-3 ${isActive ? "fill-white/70" : "fill-white/50"}`} />
        {isActive ? "Cargada en reproductor" : "Cargar en reproductor"}
      </button>
    </motion.div>
  );
}
