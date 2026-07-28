"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Music2, Trash2, Play, Clock, Disc } from "lucide-react";
import { listAudioFiles, deleteAudioFile, getStreamUrl } from "@/utils/api";
import { useAppStore, AudioFile } from "@/store/useAppStore";
import { usePlayerStore } from "@/store/usePlayerStore";

function formatDuration(seconds: number | null) {
  if (!seconds) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

export default function AudioLibrary() {
  const { audioFiles, setAudioFiles, removeAudioFile, setSelectedFile, selectedFile } =
    useAppStore();
  const { track: playerTrack, loadTrack } = usePlayerStore();

  useEffect(() => {
    listAudioFiles()
      .then(setAudioFiles)
      .catch(() => {});
  }, []);

  const handleSelect = (file: AudioFile) => {
    setSelectedFile(file);
    loadTrack({
      url: `http://127.0.0.1:8000${getStreamUrl(file.id)}`,
      title: file.original_name,
    });
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      await deleteAudioFile(id);
      removeAudioFile(id);
    } catch {}
  };

  if (audioFiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-white/30">
        <Disc className="w-10 h-10" />
        <p className="text-sm">No hay archivos cargados aún</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <AnimatePresence>
        {audioFiles.map((file) => {
          const isSelected = selectedFile?.id === file.id;
          const isPlaying =
            playerTrack?.url === `http://127.0.0.1:8000${getStreamUrl(file.id)}`;

          return (
            <AudioRow
              key={file.id}
              file={file}
              isSelected={isSelected}
              isPlaying={isPlaying}
              onSelect={() => handleSelect(file)}
              onDelete={(e) => handleDelete(e, file.id)}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function AudioRow({
  file,
  isSelected,
  isPlaying,
  onSelect,
  onDelete,
}: {
  file: AudioFile;
  isSelected: boolean;
  isPlaying: boolean;
  onSelect: () => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      onClick={onSelect}
      className={`
        flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors group
        ${isSelected
          ? "bg-brand-600/20 border border-brand-500/40"
          : "bg-surface-800 border border-surface-600 hover:bg-surface-700"
        }
      `}
    >
      <div
        className={`
          w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors
          ${isSelected ? "bg-brand-600" : "bg-surface-600 group-hover:bg-surface-500"}
        `}
      >
        {isPlaying ? (
          <PlayingBars />
        ) : isSelected ? (
          <Play className="w-3.5 h-3.5 text-white fill-white" />
        ) : (
          <Music2 className="w-3.5 h-3.5 text-white/60" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white/90 truncate">{file.original_name}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-white/40 uppercase font-mono">{file.format}</span>
          <span className="text-white/20">·</span>
          <span className="text-xs text-white/40">{formatBytes(file.size_bytes)}</span>
          {file.bitrate && (
            <>
              <span className="text-white/20">·</span>
              <span className="text-xs text-white/40">{file.bitrate} kbps</span>
            </>
          )}
          {file.sample_rate && (
            <>
              <span className="text-white/20">·</span>
              <span className="text-xs text-white/40">{(file.sample_rate / 1000).toFixed(1)} kHz</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="text-xs text-white/40 font-mono flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {formatDuration(file.duration_seconds)}
        </span>
        <button
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 p-1 rounded text-white/30 hover:text-red-400 hover:bg-red-400/10 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

function PlayingBars() {
  return (
    <div className="flex items-end gap-0.5 h-3.5">
      {[0, 0.15, 0.3].map((delay) => (
        <motion.div
          key={delay}
          className="w-0.5 bg-white rounded-full"
          animate={{ height: ["40%", "100%", "40%"] }}
          transition={{ repeat: Infinity, duration: 0.8, delay, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
