"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Music, AlertCircle, CheckCircle2, X } from "lucide-react";
import { uploadAudio } from "@/utils/api";
import { useAppStore } from "@/store/useAppStore";

const ALLOWED = ["audio/mpeg", "audio/wav", "audio/flac", "audio/aac", "audio/mp4", "audio/ogg"];
const ALLOWED_EXT = [".mp3", ".wav", ".flac", ".aac", ".m4a", ".ogg"];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

interface UploadItem {
  file: File;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

export default function AudioUploader() {
  const [queue, setQueue] = useState<UploadItem[]>([]);
  const { addAudioFile } = useAppStore();

  const processQueue = useCallback(
    async (items: UploadItem[]) => {
      for (let i = 0; i < items.length; i++) {
        setQueue((q) =>
          q.map((item, idx) =>
            idx === q.length - items.length + i
              ? { ...item, status: "uploading" }
              : item
          )
        );

        try {
          const result = await uploadAudio(items[i].file);
          if (result.file) addAudioFile(result.file);

          setQueue((q) =>
            q.map((item, idx) =>
              idx === q.length - items.length + i
                ? { ...item, status: "done" }
                : item
            )
          );
        } catch (err: any) {
          setQueue((q) =>
            q.map((item, idx) =>
              idx === q.length - items.length + i
                ? { ...item, status: "error", error: err.message }
                : item
            )
          );
        }
      }
    },
    [addAudioFile]
  );

  const onDrop = useCallback(
    (accepted: File[]) => {
      const newItems: UploadItem[] = accepted.map((file) => ({
        file,
        status: "pending",
      }));
      setQueue((q) => [...q, ...newItems]);
      processQueue(newItems);
    },
    [processQueue]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "audio/*": ALLOWED_EXT,
    },
    multiple: true,
  });

  const clearDone = () =>
    setQueue((q) => q.filter((i) => i.status !== "done" && i.status !== "error"));

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <motion.div
        {...(getRootProps() as any)}
        whileHover={{ scale: 1.005 }}
        className={`
          relative cursor-pointer rounded-xl border-2 border-dashed p-10
          flex flex-col items-center justify-center gap-3 transition-colors
          ${isDragActive
            ? "border-brand-500 bg-brand-500/10"
            : "border-surface-500 bg-surface-800 hover:border-brand-600 hover:bg-surface-700/50"
          }
        `}
      >
        <input {...getInputProps()} />

        <motion.div
          animate={isDragActive ? { y: [-4, 4, -4] } : { y: 0 }}
          transition={{ repeat: isDragActive ? Infinity : 0, duration: 0.8 }}
        >
          <Upload
            className={`w-10 h-10 ${isDragActive ? "text-brand-400" : "text-surface-500"}`}
          />
        </motion.div>

        <div className="text-center">
          <p className="text-sm font-medium text-white/80">
            {isDragActive ? "Suelta los archivos aquí" : "Arrastra archivos de audio aquí"}
          </p>
          <p className="text-xs text-white/40 mt-1">
            o haz clic para seleccionar · MP3, WAV, FLAC, AAC, M4A, OGG · máx. 500 MB
          </p>
        </div>
      </motion.div>

      {/* Upload queue */}
      <AnimatePresence>
        {queue.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="card-dark p-4 space-y-2"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-white/60 uppercase tracking-wider">
                Cola de carga
              </span>
              <button
                onClick={clearDone}
                className="text-xs text-white/40 hover:text-white/70 transition-colors"
              >
                Limpiar
              </button>
            </div>

            {queue.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 py-2 border-b border-surface-600 last:border-0"
              >
                <Music className="w-4 h-4 text-brand-400 shrink-0" />

                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white/80 truncate">{item.file.name}</p>
                  <p className="text-xs text-white/40">{formatBytes(item.file.size)}</p>
                </div>

                <StatusIcon status={item.status} />
                {item.status === "error" && (
                  <span className="text-xs text-red-400 truncate max-w-[120px]" title={item.error}>
                    {item.error}
                  </span>
                )}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusIcon({ status }: { status: UploadItem["status"] }) {
  if (status === "pending") return <div className="w-4 h-4 rounded-full bg-surface-500" />;
  if (status === "uploading")
    return (
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        className="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent"
      />
    );
  if (status === "done") return <CheckCircle2 className="w-4 h-4 text-green-400" />;
  return <AlertCircle className="w-4 h-4 text-red-400" />;
}
