"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sliders, Download, AlertCircle, Play, Layers, Music2 } from "lucide-react";
import MixerChannel, { type ChannelState } from "./MixerChannel";
import { useExport } from "@/hooks/useExport";
import { getSeparationJob } from "@/utils/api";
import { usePlayerStore } from "@/store/usePlayerStore";

const STEM_ORDER = ["vocals", "drums", "bass", "other", "guitar", "piano"];

const FORMAT_OPTIONS = [
  { id: "wav",  label: "WAV",  sub: "Sin pérdida" },
  { id: "flac", label: "FLAC", sub: "Comprimido sin pérdida" },
  { id: "mp3",  label: "MP3",  sub: "Con pérdida" },
];

const MP3_BITRATES  = ["128", "192", "256", "320"];
const WAV_BIT_DEPTHS = ["16", "24"];

export default function MixerPanel() {
  const [jobId, setJobId]               = useState("");
  const [channels, setChannels]         = useState<ChannelState[]>([]);
  const [loadingStems, setLoadingStems] = useState(false);
  const [stemError, setStemError]       = useState<string | null>(null);
  const [format, setFormat]             = useState("wav");
  const [bitrate, setBitrate]           = useState("320");
  const [bitDepth, setBitDepth]         = useState("16");

  const { state: exportState, starting, startError, run: runExport, reset } = useExport();
  const { loadTrack } = usePlayerStore();

  const isExporting = exportState && !["done", "error"].includes(exportState.status);
  const isDone      = exportState?.status === "done";

  const loadStems = async () => {
    if (!jobId.trim()) return;
    setLoadingStems(true);
    setStemError(null);
    setChannels([]);
    reset();
    try {
      const data = await getSeparationJob(jobId.trim());
      if (data.status !== "done") {
        setStemError("La separación aún no ha terminado");
        return;
      }
      const stems: string[] = data.tracks.map((t: any) => t.stem);
      const ordered = STEM_ORDER.filter((s) => stems.includes(s));
      const rest    = stems.filter((s) => !STEM_ORDER.includes(s));
      const all     = [...ordered, ...rest];
      setChannels(all.map((stem) => ({ stem, volume: 1.0, pan: 0.0, muted: false, solo: false })));
    } catch (e: any) {
      setStemError(e.message);
    } finally {
      setLoadingStems(false);
    }
  };

  const updateChannel = (stem: string, updates: Partial<ChannelState>) => {
    setChannels((prev) => prev.map((ch) => (ch.stem === stem ? { ...ch, ...updates } : ch)));
    reset();
  };

  const handleExport = () => {
    runExport({ separationJobId: jobId.trim(), format, bitrate, bitDepth, channels });
  };

  const handleListenResult = () => {
    if (!exportState?.job_id) return;
    loadTrack({
      url: `http://127.0.0.1:8000/api/v1/export/${exportState.job_id}/download`,
      title: `Mezcla exportada (${format.toUpperCase()})`,
      label: "Mixer",
    });
  };

  const anySolo   = channels.some((c) => c.solo);
  const hasStems  = channels.length > 0;

  return (
    <div className="space-y-5">
      {/* Job ID input */}
      <div className="card-dark p-4 space-y-3">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-widest">
          Separación de origen
        </p>
        <div className="flex gap-2">
          <input
            value={jobId}
            onChange={(e) => { setJobId(e.target.value.trim()); setChannels([]); reset(); }}
            placeholder="Job ID de separación..."
            className="flex-1 bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-sm text-white/80 placeholder-white/20 focus:outline-none focus:border-brand-500 font-mono"
          />
          <button
            onClick={loadStems}
            disabled={!jobId.trim() || loadingStems}
            className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 disabled:bg-surface-600 disabled:text-white/30 text-white text-sm font-medium transition-all flex items-center gap-2"
          >
            <Layers className="w-4 h-4" />
            {loadingStems ? "Cargando..." : "Cargar pistas"}
          </button>
        </div>
        {stemError && (
          <p className="text-xs text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {stemError}
          </p>
        )}
      </div>

      {/* Mixer channels */}
      {hasStems && (
        <div className="card-dark p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-widest flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5" /> Mezclador
            </p>
            <span className="text-[10px] text-white/25">Doble clic en pan → centro</span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1">
            {channels.map((ch) => (
              <MixerChannel
                key={ch.stem}
                channel={anySolo ? { ...ch, muted: ch.muted || !ch.solo } : ch}
                isActive={!isExporting}
                onChange={(updates) => updateChannel(ch.stem, updates)}
              />
            ))}
          </div>

          {anySolo && (
            <p className="text-xs text-yellow-400/70 flex items-center gap-1">
              <Music2 className="w-3 h-3" /> Solo activo — solo se mezclarán las pistas marcadas
            </p>
          )}
        </div>
      )}

      {/* Export options */}
      {hasStems && (
        <div className="card-dark p-4 space-y-4">
          <p className="text-xs font-semibold text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Download className="w-3.5 h-3.5" /> Exportar mezcla
          </p>

          <div className="grid grid-cols-3 gap-2">
            {FORMAT_OPTIONS.map((f) => (
              <button
                key={f.id}
                onClick={() => { setFormat(f.id); reset(); }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  format === f.id
                    ? "bg-brand-600/20 border-brand-500/40"
                    : "bg-surface-700 border-surface-500 hover:border-surface-400"
                }`}
              >
                <p className={`text-sm font-bold ${format === f.id ? "text-brand-300" : "text-white/80"}`}>
                  {f.label}
                </p>
                <p className="text-xs text-white/40 mt-0.5">{f.sub}</p>
              </button>
            ))}
          </div>

          {format === "mp3" && (
            <div className="space-y-1.5">
              <p className="text-xs text-white/40">Bitrate</p>
              <div className="flex gap-2 flex-wrap">
                {MP3_BITRATES.map((b) => (
                  <button
                    key={b}
                    onClick={() => setBitrate(b)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      bitrate === b
                        ? "bg-brand-600/20 border-brand-500/40 text-brand-300"
                        : "bg-surface-700 border-surface-500 text-white/50 hover:border-surface-400"
                    }`}
                  >
                    {b} kbps
                  </button>
                ))}
              </div>
            </div>
          )}

          {(format === "wav" || format === "flac") && (
            <div className="space-y-1.5">
              <p className="text-xs text-white/40">Profundidad de bits</p>
              <div className="flex gap-2">
                {WAV_BIT_DEPTHS.map((d) => (
                  <button
                    key={d}
                    onClick={() => setBitDepth(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      bitDepth === d
                        ? "bg-brand-600/20 border-brand-500/40 text-brand-300"
                        : "bg-surface-700 border-surface-500 text-white/50 hover:border-surface-400"
                    }`}
                  >
                    {d}-bit
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleExport}
            disabled={!!isExporting || starting}
            className={`
              w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all
              ${isExporting || starting
                ? "bg-surface-700 text-white/30 cursor-not-allowed"
                : "bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30"
              }
            `}
          >
            <Download className="w-4 h-4" />
            {starting ? "Iniciando..." : isExporting ? "Exportando..." : `Exportar como ${format.toUpperCase()}`}
          </button>

          {startError && (
            <p className="text-xs text-red-400 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {startError}
            </p>
          )}
        </div>
      )}

      {/* Progress */}
      <AnimatePresence>
        {isExporting && exportState && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="card-dark p-4 space-y-3"
          >
            <div className="flex justify-between text-sm">
              <span className="text-white/60">{exportState.message}</span>
              <span className="font-mono text-brand-400">{exportState.progress}%</span>
            </div>
            <div className="h-2 bg-surface-600 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
                animate={{ width: `${exportState.progress}%` }}
                transition={{ ease: "easeOut", duration: 0.4 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result */}
      {isDone && exportState && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex gap-2"
        >
          <button
            onClick={handleListenResult}
            className="flex-1 py-2.5 rounded-lg bg-brand-600/20 border border-brand-500/30 text-brand-300 text-sm font-medium flex items-center justify-center gap-2 hover:bg-brand-600/30 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" /> Escuchar resultado
          </button>
          <a
            href={`http://127.0.0.1:8000/api/v1/export/${exportState.job_id}/download`}
            download={exportState.filename}
            className="flex-1 py-2.5 rounded-lg bg-surface-700 border border-surface-500 text-white/60 text-sm font-medium flex items-center justify-center gap-2 hover:bg-surface-600 transition-colors"
          >
            <Download className="w-4 h-4" /> Descargar {exportState.filename.split(".").pop()?.toUpperCase()}
          </a>
        </motion.div>
      )}

      {/* Empty state */}
      {!hasStems && !loadingStems && (
        <div className="py-12 flex flex-col items-center gap-2 text-white/30">
          <Sliders className="w-10 h-10" />
          <p className="text-sm">Ingresa un Job ID de separación para comenzar</p>
        </div>
      )}
    </div>
  );
}
