"use client";

import { motion } from "framer-motion";
import type { NotesResult } from "@/hooks/useAnalysis";

interface NoteCardProps {
  label: string;
  note: string | null;
  freq: number | null;
  color: string;
}

function NoteCard({ label, note, freq, color }: NoteCardProps) {
  return (
    <div className={`rounded-xl border p-3 bg-surface-700/50 ${color}`}>
      <p className="text-xs text-white/40 mb-1">{label}</p>
      <p className="text-lg font-bold text-white font-mono">
        {note ?? "—"}
      </p>
      {freq !== null && (
        <p className="text-xs text-white/40 font-mono mt-0.5">
          {freq.toFixed(1)} Hz
        </p>
      )}
    </div>
  );
}

export default function NoteDisplay({ notes }: { notes: NotesResult }) {
  const hasData = notes.detected_count > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="card-dark p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-widest">
          Análisis de Notas
        </p>
        {hasData && (
          <span className="text-xs text-white/30 bg-surface-700 px-2 py-0.5 rounded-full">
            {notes.detected_count.toLocaleString()} notas detectadas
          </span>
        )}
      </div>

      {!hasData ? (
        <p className="text-sm text-white/30 py-4 text-center">
          No se detectaron notas en esta pista
        </p>
      ) : (
        <>
          {/* Range label */}
          <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-surface-700/50 border border-surface-500">
            <div>
              <p className="text-xs text-white/40">Rango tonal</p>
              <p className="text-base font-bold text-white font-mono">{notes.range_label}</p>
            </div>
            <div className="w-px h-8 bg-surface-500 mx-1" />
            <div>
              <p className="text-xs text-white/40">Amplitud</p>
              <p className="text-base font-bold text-white">{notes.range_semitones} semitonos</p>
            </div>
            {notes.main_note && (
              <>
                <div className="w-px h-8 bg-surface-500 mx-1" />
                <div>
                  <p className="text-xs text-white/40">Nota principal</p>
                  <p className="text-base font-bold text-brand-400 font-mono">{notes.main_note}</p>
                </div>
              </>
            )}
          </div>

          {/* Note cards */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <NoteCard
              label="Más grave"
              note={notes.lowest?.note ?? null}
              freq={notes.lowest?.freq_hz ?? null}
              color="border-blue-500/20"
            />
            <NoteCard
              label="Promedio"
              note={notes.average?.note ?? null}
              freq={notes.average?.freq_hz ?? null}
              color="border-brand-500/20"
            />
            <NoteCard
              label="Más aguda"
              note={notes.highest?.note ?? null}
              freq={notes.highest?.freq_hz ?? null}
              color="border-purple-500/20"
            />
          </div>

          {/* Top notes */}
          {notes.top_notes.length > 0 && (
            <div>
              <p className="text-xs text-white/30 mb-2">Notas más frecuentes</p>
              <div className="flex gap-2 flex-wrap">
                {notes.top_notes.map((n, i) => {
                  const maxCount = notes.top_notes[0].count;
                  const pct = Math.round((n.count / maxCount) * 100);
                  return (
                    <div
                      key={n.note}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-surface-700 border border-surface-500"
                    >
                      <span className="text-xs font-mono font-bold text-white/80">{n.note}</span>
                      <div className="w-12 h-1 bg-surface-600 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-brand-500 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: i * 0.1, duration: 0.5 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
