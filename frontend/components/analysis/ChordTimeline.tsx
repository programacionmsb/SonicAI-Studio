"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import type { ChordEntry } from "@/hooks/useAnalysis";
import { usePlayerStore } from "@/store/usePlayerStore";

function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const CHORD_COLORS: Record<string, string> = {
  Major: "text-yellow-300 border-yellow-500/30 bg-yellow-500/8",
  Minor: "text-blue-300 border-blue-500/30 bg-blue-500/8",
};

function parseChord(chord: string) {
  if (chord === "N.C.") return { root: "N.C.", quality: "" };
  const match = chord.match(/^(.+?)\s+(Major|Minor)$/);
  if (match) return { root: match[1], quality: match[2] };
  return { root: chord, quality: "" };
}

interface ChordTimelineProps {
  chords: ChordEntry[];
  duration: number;
}

export default function ChordTimeline({ chords, duration }: ChordTimelineProps) {
  const { seekTo, currentTime, isReady } = usePlayerStore();
  const listRef = useRef<HTMLDivElement>(null);

  if (chords.length === 0) {
    return (
      <div className="card-dark p-5">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-3">
          Progresión de Acordes
        </p>
        <p className="text-sm text-white/30 py-4 text-center">No se detectaron acordes</p>
      </div>
    );
  }

  const handleSeekToChord = (time: number) => {
    if (!isReady || !duration) return;
    seekTo(time / duration);
  };

  const activeIndex = chords.reduce((best, c, i) => {
    return c.time <= currentTime ? i : best;
  }, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="card-dark p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-widest">
          Progresión de Acordes
        </p>
        <span className="text-xs text-white/30 bg-surface-700 px-2 py-0.5 rounded-full">
          {chords.length} cambios
        </span>
      </div>

      {/* Visual timeline bar */}
      {duration > 0 && (
        <div className="relative h-2 bg-surface-700 rounded-full mb-4 overflow-hidden">
          {chords.map((c, i) => {
            const next = chords[i + 1];
            const start = c.time / duration;
            const end = next ? next.time / duration : 1;
            const width = (end - start) * 100;
            const hue = ((i * 37) % 360);
            return (
              <div
                key={i}
                className="absolute top-0 h-full opacity-60"
                style={{
                  left: `${start * 100}%`,
                  width: `${width}%`,
                  background: `hsl(${hue}, 70%, 55%)`,
                }}
              />
            );
          })}
          {/* Playhead */}
          {currentTime > 0 && (
            <div
              className="absolute top-0 h-full w-0.5 bg-white/80 z-10"
              style={{ left: `${(currentTime / duration) * 100}%` }}
            />
          )}
        </div>
      )}

      {/* Chord list */}
      <div ref={listRef} className="max-h-72 overflow-y-auto space-y-1 pr-1">
        {chords.map((c, i) => {
          const { root, quality } = parseChord(c.chord);
          const colorClass = CHORD_COLORS[quality] ?? "text-white/70 border-white/10 bg-white/5";
          const isActive = i === activeIndex;

          return (
            <motion.button
              key={i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i * 0.015, 0.5) }}
              onClick={() => handleSeekToChord(c.time)}
              className={`
                w-full flex items-center gap-3 px-3 py-2 rounded-lg border transition-all text-left
                ${isActive
                  ? "bg-brand-600/20 border-brand-500/40 scale-[1.01]"
                  : `${colorClass} hover:bg-white/5`
                }
              `}
            >
              <span className="text-xs font-mono text-white/30 w-10 shrink-0">{fmtTime(c.time)}</span>
              <span className={`text-sm font-bold font-mono ${isActive ? "text-brand-300" : ""}`}>
                {root}
              </span>
              {quality && (
                <span className="text-xs text-white/40">{quality}</span>
              )}
              <div className="flex-1" />
              <div
                className="w-1.5 h-1.5 rounded-full opacity-50"
                style={{ background: `hsl(${(i * 37) % 360}, 70%, 55%)` }}
              />
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
