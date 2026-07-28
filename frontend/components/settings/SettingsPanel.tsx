"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Cpu, FolderOpen, Globe, Moon, Zap, CheckCircle2 } from "lucide-react";
import { getSettings, patchSetting } from "@/utils/api";
import { useSettingsStore } from "@/store/useSettingsStore";

const DEMUCS_MODELS = [
  { id: "htdemucs",    label: "htdemucs",    desc: "4 pistas · Recomendado" },
  { id: "htdemucs_6s", label: "htdemucs_6s", desc: "6 pistas · Guitarra + Piano" },
  { id: "htdemucs_ft", label: "htdemucs_ft", desc: "4 pistas · Fine-tuned vocals" },
  { id: "mdx_extra",   label: "mdx_extra",   desc: "4 pistas · Alta calidad vocal" },
];

function ToggleSwitch({
  value, onChange, loading,
}: { value: boolean; onChange: (v: boolean) => void; loading?: boolean }) {
  return (
    <button
      onClick={() => onChange(!value)}
      disabled={loading}
      className={`
        relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none
        ${value ? "bg-brand-600" : "bg-surface-500"}
        ${loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
      `}
    >
      <span
        className={`
          absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200
          ${value ? "translate-x-5" : "translate-x-0"}
        `}
      />
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card-dark p-5 space-y-4">
      <p className="text-xs font-semibold text-white/40 uppercase tracking-widest">{title}</p>
      {children}
    </div>
  );
}

function SettingRow({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm text-white/80">{label}</p>
        {desc && <p className="text-xs text-white/35 mt-0.5">{desc}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPanel() {
  const { language, theme, useGpu, defaultModel, setLanguage, setTheme, setUseGpu, setDefaultModel } = useSettingsStore();
  const [config, setConfig]     = useState<any>(null);
  const [saving, setSaving]     = useState<string | null>(null);
  const [saved, setSaved]       = useState<string | null>(null);

  useEffect(() => {
    getSettings().then(setConfig).catch(() => {});
  }, []);

  const patch = async (path: string, value: any, storeKey?: string) => {
    setSaving(path);
    try {
      const updated = await patchSetting(path, value);
      setConfig(updated);
      setSaved(path);
      setTimeout(() => setSaved(null), 2000);
    } catch {}
    setSaving(null);
  };

  const handleGpu = (v: boolean) => {
    setUseGpu(v);
    patch("processing.use_gpu", v);
  };

  const handleModel = (m: string) => {
    setDefaultModel(m);
    patch("processing.demucs_model", m);
  };

  const handleLanguage = (lang: "es" | "en") => {
    setLanguage(lang);
    patch("app.language", lang);
  };

  const handleTheme = (t: "dark" | "light") => {
    setTheme(t);
    patch("ui.theme", t);
  };

  return (
    <div className="space-y-5">
      {/* Processing */}
      <Section title="Procesamiento">
        <SettingRow
          label="Usar GPU (CUDA)"
          desc="Acelera Demucs con GPU NVIDIA. Requiere CUDA instalado."
        >
          <ToggleSwitch value={useGpu} onChange={handleGpu} loading={saving === "processing.use_gpu"} />
        </SettingRow>

        <div className="space-y-2 pt-1">
          <p className="text-sm text-white/80">Modelo Demucs por defecto</p>
          <div className="grid grid-cols-2 gap-2">
            {DEMUCS_MODELS.map((m) => (
              <button
                key={m.id}
                onClick={() => handleModel(m.id)}
                className={`
                  text-left p-3 rounded-lg border transition-all
                  ${defaultModel === m.id
                    ? "bg-brand-600/20 border-brand-500/40"
                    : "bg-surface-700 border-surface-500 hover:border-surface-400"
                  }
                `}
              >
                <div className="flex items-center justify-between">
                  <p className={`text-xs font-mono font-semibold ${defaultModel === m.id ? "text-brand-300" : "text-white/70"}`}>
                    {m.label}
                  </p>
                  {defaultModel === m.id && <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />}
                </div>
                <p className="text-[10px] text-white/35 mt-0.5">{m.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Interface */}
      <Section title="Interfaz">
        <SettingRow label="Idioma / Language">
          <div className="flex gap-1 p-0.5 bg-surface-700 border border-surface-500 rounded-lg">
            {(["es", "en"] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguage(lang)}
                className={`
                  px-3 py-1 rounded-md text-xs font-semibold transition-all
                  ${language === lang ? "bg-brand-600 text-white" : "text-white/40 hover:text-white/70"}
                `}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </SettingRow>

        <SettingRow label="Tema" desc="El modo claro es experimental.">
          <div className="flex gap-1 p-0.5 bg-surface-700 border border-surface-500 rounded-lg">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                onClick={() => handleTheme(t)}
                className={`
                  px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1
                  ${theme === t ? "bg-brand-600 text-white" : "text-white/40 hover:text-white/70"}
                `}
              >
                <Moon className="w-3 h-3" />
                {t === "dark" ? "Oscuro" : "Claro"}
              </button>
            ))}
          </div>
        </SettingRow>
      </Section>

      {/* Paths */}
      <Section title="Rutas y Almacenamiento">
        <SettingRow
          label="Carpeta de salida"
          desc="Los archivos procesados se guardan aquí"
        >
          <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-700 border border-surface-500 rounded-lg">
            <FolderOpen className="w-3.5 h-3.5 text-white/40 shrink-0" />
            <span className="text-xs font-mono text-white/50">
              {config?.output?.directory ?? "outputs"}
            </span>
          </div>
        </SettingRow>

        <SettingRow
          label="Tamaño máximo de archivo"
          desc="Archivos más grandes serán rechazados"
        >
          <span className="text-sm font-mono text-brand-300">
            {config?.processing?.max_file_size_mb ?? 500} MB
          </span>
        </SettingRow>
      </Section>

      {/* About */}
      <Section title="Acerca de">
        <div className="space-y-2 text-sm text-white/50">
          <div className="flex justify-between">
            <span>Versión</span>
            <span className="font-mono text-white/70">{config?.app?.version ?? "1.0.0"}</span>
          </div>
          <div className="flex justify-between">
            <span>Procesamiento</span>
            <span className="text-green-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> 100% local
            </span>
          </div>
          <div className="flex justify-between">
            <span>Conexión a internet</span>
            <span className="text-red-400">Nunca requerida</span>
          </div>
        </div>
      </Section>

      {saved && (
        <motion.p
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="text-xs text-green-400 flex items-center gap-1 justify-center"
        >
          <CheckCircle2 className="w-3.5 h-3.5" /> Configuración guardada
        </motion.p>
      )}
    </div>
  );
}
