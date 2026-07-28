"use client";

import { useEffect, useRef } from "react";

const STEM_COLORS: Record<string, string> = {
  vocals:  "from-pink-500 to-rose-600",
  drums:   "from-yellow-500 to-orange-600",
  bass:    "from-blue-500 to-indigo-600",
  other:   "from-green-500 to-emerald-600",
  guitar:  "from-purple-500 to-violet-600",
  piano:   "from-cyan-500 to-sky-600",
};

const STEM_ABBR: Record<string, string> = {
  vocals: "VOC",
  drums:  "DRM",
  bass:   "BAS",
  other:  "OTH",
  guitar: "GTR",
  piano:  "PNO",
};

export interface ChannelState {
  stem: string;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
}

interface Props {
  channel: ChannelState;
  isActive: boolean;
  onChange: (updates: Partial<ChannelState>) => void;
}

const VU_BARS = 8;

export default function MixerChannel({ channel, isActive, onChange }: Props) {
  const barRefs = useRef<(HTMLDivElement | null)[]>(Array(VU_BARS).fill(null));
  const rafRef = useRef<number | null>(null);
  const levelRef = useRef(0);

  const color = STEM_COLORS[channel.stem] ?? "from-gray-500 to-gray-600";
  const abbr  = STEM_ABBR[channel.stem]  ?? channel.stem.slice(0, 3).toUpperCase();

  useEffect(() => {
    const animate = () => {
      if (!channel.muted && isActive) {
        const target = Math.random() * channel.volume * 0.8;
        levelRef.current = levelRef.current * 0.55 + target * 0.45;
      } else {
        levelRef.current *= 0.8;
      }

      const lv = levelRef.current;
      barRefs.current.forEach((bar, i) => {
        if (!bar) return;
        const threshold = (VU_BARS - 1 - i) / VU_BARS;
        const on = lv > threshold;
        bar.style.opacity = on ? "1" : "0.12";
        bar.style.backgroundColor = on
          ? i < 1 ? "#ef4444" : i < 3 ? "#eab308" : "#22c55e"
          : "#374151";
      });

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [channel.volume, channel.muted, isActive]);

  const panLabel =
    channel.pan === 0
      ? "C"
      : channel.pan > 0
        ? `R${Math.round(channel.pan * 100)}`
        : `L${Math.round(-channel.pan * 100)}`;

  return (
    <div className={`
      flex flex-col items-center gap-2 px-3 py-3 rounded-xl border w-[74px] transition-all
      ${channel.muted
        ? "bg-surface-800/40 border-surface-700 opacity-50"
        : "bg-surface-800 border-surface-600"
      }
    `}>
      {/* Label strip */}
      <div className={`w-full py-1 rounded-md bg-gradient-to-r ${color} text-center`}>
        <span className="text-[10px] font-black text-white tracking-widest">{abbr}</span>
      </div>

      {/* VU + fader */}
      <div className="flex gap-2 h-28 items-stretch">
        {/* VU bars (bottom-up) */}
        <div className="flex flex-col-reverse gap-[2px] justify-start">
          {Array.from({ length: VU_BARS }).map((_, i) => (
            <div
              key={i}
              ref={(el) => { barRefs.current[i] = el; }}
              style={{ width: 8, height: 10, borderRadius: 2, opacity: 0.12, backgroundColor: "#374151", transition: "background-color 60ms" }}
            />
          ))}
        </div>

        {/* Vertical volume fader */}
        <div className="flex flex-col items-center gap-1 flex-1">
          <span className="text-[9px] text-white/30 font-mono leading-none">
            {Math.round(channel.volume * 100)}
          </span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.01}
            value={channel.volume}
            onChange={(e) => onChange({ volume: parseFloat(e.target.value) })}
            className="accent-brand-500 cursor-pointer flex-1"
            style={{
              writingMode: "vertical-lr",
              direction: "rtl",
              WebkitAppearance: "slider-vertical",
              width: 20,
            } as React.CSSProperties}
          />
        </div>
      </div>

      {/* Pan slider */}
      <div className="w-full space-y-0.5">
        <div className="flex justify-between text-[9px] text-white/25">
          <span>L</span>
          <span className="text-white/40 font-mono text-[9px]">{panLabel}</span>
          <span>R</span>
        </div>
        <input
          type="range"
          min={-1}
          max={1}
          step={0.05}
          value={channel.pan}
          onChange={(e) => onChange({ pan: parseFloat(e.target.value) })}
          onDoubleClick={() => onChange({ pan: 0 })}
          className="w-full h-1.5 accent-brand-500 cursor-pointer"
        />
      </div>

      {/* Mute / Solo */}
      <div className="flex gap-1 w-full">
        <button
          onClick={() => onChange({ muted: !channel.muted })}
          className={`flex-1 py-1 rounded text-[10px] font-bold transition-all ${
            channel.muted
              ? "bg-red-600 text-white"
              : "bg-surface-600 text-white/40 hover:text-white/70"
          }`}
        >
          M
        </button>
        <button
          onClick={() => onChange({ solo: !channel.solo })}
          className={`flex-1 py-1 rounded text-[10px] font-bold transition-all ${
            channel.solo
              ? "bg-yellow-500 text-black"
              : "bg-surface-600 text-white/40 hover:text-white/70"
          }`}
        >
          S
        </button>
      </div>

      <span className="text-[10px] text-white/25 capitalize truncate w-full text-center">
        {channel.stem}
      </span>
    </div>
  );
}
