"use client";

import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Pause, Square, SkipBack, SkipForward,
  Volume2, VolumeX, Music2,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { useWaveSurfer } from "@/hooks/useWaveSurfer";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function fmt(s: number): string {
  if (!s || isNaN(s) || !isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function PlayerBar() {
  const containerRef = useRef<HTMLDivElement>(null);
  useWaveSurfer(containerRef);

  const {
    track,
    isPlaying,
    isLoading,
    isReady,
    currentTime,
    duration,
    volume,
    isMuted,
    playbackRate,
    zoomLevel,
    togglePlay,
    stop,
    skip,
    setVolume,
    toggleMute,
    setPlaybackRate,
    setZoomLevel,
  } = usePlayerStore();

  const hasTrack = !!track;
  const canControl = isReady && hasTrack;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-surface-600 bg-surface-800/96 backdrop-blur-md shadow-2xl">
      {/* Waveform strip */}
      <div className="relative px-0 bg-surface-900/50" style={{ height: 64 }}>
        {/* WaveSurfer container — always mounted so the instance persists */}
        <div
          ref={containerRef}
          className="absolute inset-0 w-full"
          style={{ opacity: hasTrack ? 1 : 0.15, transition: "opacity 0.3s" }}
        />

        {/* Empty state overlay */}
        {!hasTrack && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-xs text-white/25 flex items-center gap-2">
              <Music2 className="w-3.5 h-3.5" />
              Selecciona un archivo para reproducir
            </p>
          </div>
        )}

        {/* Loading indicator */}
        {isLoading && (
          <motion.div
            className="absolute bottom-0 left-0 h-0.5 bg-brand-500"
            animate={{ width: ["0%", "70%", "85%"] }}
            transition={{ duration: 2, ease: "easeOut" }}
          />
        )}
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-3 px-4 py-2.5">
        {/* Track info — left */}
        <div className="w-52 min-w-0 shrink-0">
          <AnimatePresence mode="wait">
            {track ? (
              <motion.div
                key={track.url}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
              >
                <p className="text-xs font-medium text-white/85 truncate leading-tight">
                  {track.title}
                </p>
                {track.label && (
                  <span className="text-xs text-brand-400">{track.label}</span>
                )}
              </motion.div>
            ) : (
              <p className="text-xs text-white/25">Sin reproducción</p>
            )}
          </AnimatePresence>
        </div>

        {/* Main controls — center */}
        <div className="flex-1 flex items-center justify-center gap-2">
          {/* Skip back */}
          <ControlBtn onClick={() => skip(-5)} disabled={!canControl} title="Retroceder 5s">
            <SkipBack className="w-4 h-4" />
          </ControlBtn>

          {/* Play / Pause */}
          <button
            onClick={togglePlay}
            disabled={!hasTrack || (!isReady && !isLoading)}
            className={`
              w-9 h-9 rounded-full flex items-center justify-center transition-all
              ${canControl
                ? "bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/40"
                : "bg-surface-600 text-white/30 cursor-not-allowed"
              }
            `}
          >
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white"
              />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-white" />
            ) : (
              <Play className="w-4 h-4 fill-white ml-0.5" />
            )}
          </button>

          {/* Skip forward */}
          <ControlBtn onClick={() => skip(5)} disabled={!canControl} title="Adelantar 5s">
            <SkipForward className="w-4 h-4" />
          </ControlBtn>

          {/* Stop */}
          <ControlBtn onClick={stop} disabled={!canControl} title="Detener">
            <Square className="w-3.5 h-3.5 fill-current" />
          </ControlBtn>

          {/* Time display */}
          <span className="text-xs font-mono text-white/40 ml-2 tabular-nums">
            {fmt(currentTime)}
            <span className="text-white/20 mx-1">/</span>
            {fmt(duration)}
          </span>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-3 w-72 justify-end shrink-0">
          {/* Volume */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleMute}
              className="text-white/40 hover:text-white/70 transition-colors"
              title={isMuted ? "Activar sonido" : "Silenciar"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-20 h-1 accent-brand-500 cursor-pointer"
            />
          </div>

          {/* Separator */}
          <div className="w-px h-4 bg-surface-500" />

          {/* Playback speed */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-white/30">vel.</span>
            <select
              value={playbackRate}
              onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
              className="
                bg-surface-700 border border-surface-500 rounded-md
                text-xs text-white/70 px-1.5 py-1 cursor-pointer
                focus:outline-none focus:border-brand-500 transition-colors
              "
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>

          {/* Separator */}
          <div className="w-px h-4 bg-surface-500" />

          {/* Zoom */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-white/30">zoom</span>
            <input
              type="range"
              min={0}
              max={200}
              step={10}
              value={zoomLevel}
              onChange={(e) => setZoomLevel(parseInt(e.target.value))}
              className="w-16 h-1 accent-brand-500 cursor-pointer"
              title={`Zoom: ${zoomLevel} px/s`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ControlBtn({
  onClick,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`
        w-7 h-7 rounded-lg flex items-center justify-center transition-colors
        ${disabled
          ? "text-white/20 cursor-not-allowed"
          : "text-white/50 hover:text-white/90 hover:bg-surface-600"
        }
      `}
    >
      {children}
    </button>
  );
}
