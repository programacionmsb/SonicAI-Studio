"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Scissors, ArrowLeftRight, BarChart2, CheckCircle2, XCircle,
  Clock, RefreshCw, Copy, Check,
} from "lucide-react";
import { getHistory } from "@/utils/api";

interface SepItem {
  job_id: string;
  model: string;
  status: string;
  audio_name: string;
  track_count: number;
  created_at: string | null;
  finished_at: string | null;
}

interface ProcItem {
  job_id: string;
  operation: string;
  source_label: string;
  parameters: Record<string, any>;
  status: string;
  created_at: string | null;
  finished_at: string | null;
}

interface AnalItem {
  analysis_id: string;
  source_label: string;
  status: string;
  key: { root?: string; scale?: string } | null;
  created_at: string | null;
}

type HistTab = "separations" | "processing" | "analyses";

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("es-ES", {
    day: "2-digit", month: "2-digit", year: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { color: string; icon: React.ReactNode }> = {
    done:    { color: "text-green-400 bg-green-500/10 border-green-500/30", icon: <CheckCircle2 className="w-3 h-3" /> },
    error:   { color: "text-red-400 bg-red-500/10 border-red-500/30",       icon: <XCircle className="w-3 h-3" /> },
    running: { color: "text-brand-400 bg-brand-500/10 border-brand-500/30", icon: <Clock className="w-3 h-3" /> },
    pending: { color: "text-white/40 bg-surface-600/20 border-surface-500/30", icon: <Clock className="w-3 h-3" /> },
  };
  const s = map[status] ?? map.pending;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${s.color}`}>
      {s.icon} {status}
    </span>
  );
}

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button onClick={copy} className="flex items-center gap-1 font-mono text-[10px] text-white/30 hover:text-white/60 transition-colors">
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
      {id.slice(0, 8)}…
    </button>
  );
}

export default function HistoryPanel() {
  const [tab, setTab] = useState<HistTab>("separations");
  const [data, setData] = useState<{ separations: SepItem[]; processing: ProcItem[]; analyses: AnalItem[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await getHistory();
      setData(d);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const TABS: { id: HistTab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: "separations", label: "Separaciones", icon: <Scissors className="w-3.5 h-3.5" />,      count: data?.separations.length ?? 0 },
    { id: "processing",  label: "Procesos",      icon: <ArrowLeftRight className="w-3.5 h-3.5" />, count: data?.processing.length ?? 0 },
    { id: "analyses",    label: "Análisis",       icon: <BarChart2 className="w-3.5 h-3.5" />,     count: data?.analyses.length ?? 0 },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 p-1 bg-surface-800 border border-surface-600 rounded-xl">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`
                flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all
                ${tab === t.id ? "bg-brand-600 text-white shadow" : "text-white/50 hover:text-white/80"}
              `}
            >
              {t.icon}
              {t.label}
              {t.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${tab === t.id ? "bg-white/20" : "bg-surface-600 text-white/40"}`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-white/50 hover:text-white/80 border border-surface-600 hover:border-surface-500 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Actualizar
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-400 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">{error}</p>
      )}

      {/* Content */}
      {!data && !loading && !error && (
        <div className="py-12 text-center text-white/30 text-sm">Sin datos de historial aún</div>
      )}

      {loading && (
        <div className="py-12 text-center text-white/30 text-sm">Cargando historial...</div>
      )}

      {data && tab === "separations" && (
        <div className="space-y-2">
          {data.separations.length === 0 && (
            <p className="py-8 text-center text-sm text-white/30">Sin separaciones registradas</p>
          )}
          {data.separations.map((item, i) => (
            <motion.div
              key={item.job_id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="card-dark p-4 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-brand-600/20 border border-brand-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Scissors className="w-4 h-4 text-brand-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-white/80 font-medium truncate">{item.audio_name}</p>
                  <p className="text-xs text-white/40 mt-0.5">
                    Modelo: <span className="font-mono text-white/60">{item.model}</span>
                    {item.track_count > 0 && <span className="ml-2">· {item.track_count} pistas</span>}
                  </p>
                  <p className="text-[10px] text-white/25 mt-1">{fmtDate(item.created_at)}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <StatusBadge status={item.status} />
                <CopyId id={item.job_id} />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {data && tab === "processing" && (
        <div className="space-y-2">
          {data.processing.length === 0 && (
            <p className="py-8 text-center text-sm text-white/30">Sin procesos registrados</p>
          )}
          {data.processing.map((item, i) => {
            const opLabel = item.operation === "pitch_shift" ? "Pitch Shift" : "Time Stretch";
            const paramStr = item.operation === "pitch_shift"
              ? `${item.parameters.semitones > 0 ? "+" : ""}${item.parameters.semitones} st`
              : `×${item.parameters.rate}`;
            return (
              <motion.div
                key={item.job_id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="card-dark p-4 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0 mt-0.5">
                    <ArrowLeftRight className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-white/80 font-medium truncate">{item.source_label}</p>
                    <p className="text-xs text-white/40 mt-0.5">
                      {opLabel}
                      {paramStr && <span className="ml-2 font-mono text-white/60">{paramStr}</span>}
                    </p>
                    <p className="text-[10px] text-white/25 mt-1">{fmtDate(item.created_at)}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <StatusBadge status={item.status} />
                  <CopyId id={item.job_id} />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {data && tab === "analyses" && (
        <div className="space-y-2">
          {data.analyses.length === 0 && (
            <p className="py-8 text-center text-sm text-white/30">Sin análisis registrados</p>
          )}
          {data.analyses.map((item, i) => (
            <motion.div
              key={item.analysis_id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="card-dark p-4 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-green-600/20 border border-green-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <BarChart2 className="w-4 h-4 text-green-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-white/80 font-medium truncate">{item.source_label}</p>
                  {item.key && (
                    <p className="text-xs text-white/40 mt-0.5">
                      Tonalidad: <span className="font-semibold text-white/70">{item.key.root} {item.key.scale}</span>
                    </p>
                  )}
                  <p className="text-[10px] text-white/25 mt-1">{fmtDate(item.created_at)}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <StatusBadge status={item.status} />
                <CopyId id={item.analysis_id} />
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
