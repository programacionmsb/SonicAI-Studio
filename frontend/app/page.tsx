"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Wand2, Music, Scissors, BarChart2, Settings, ArrowLeftRight, Sliders, History } from "lucide-react";
import AudioUploader from "@/components/AudioUploader";
import AudioLibrary from "@/components/AudioLibrary";
import SeparationPanel from "@/components/SeparationPanel";
import AnalysisPanel from "@/components/analysis/AnalysisPanel";
import ProcessingPanel from "@/components/processing/ProcessingPanel";
import MixerPanel from "@/components/mixer/MixerPanel";
import HistoryPanel from "@/components/history/HistoryPanel";
import SettingsPanel from "@/components/settings/SettingsPanel";
import { useAppStore, type ActiveTab } from "@/store/useAppStore";

const TABS: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
  { id: "library",    label: "Biblioteca", icon: <Music className="w-4 h-4" /> },
  { id: "separation", label: "Separar",    icon: <Scissors className="w-4 h-4" /> },
  { id: "analysis",   label: "Análisis",   icon: <BarChart2 className="w-4 h-4" /> },
  { id: "processing", label: "Procesar",   icon: <ArrowLeftRight className="w-4 h-4" /> },
  { id: "mixer",      label: "Mixer",      icon: <Sliders className="w-4 h-4" /> },
  { id: "history",    label: "Historial",  icon: <History className="w-4 h-4" /> },
  { id: "settings",   label: "Config",     icon: <Settings className="w-4 h-4" /> },
];

export default function Home() {
  const { activeTab, setActiveTab, selectedFile } = useAppStore();

  return (
    <div className="min-h-screen bg-surface-900 flex flex-col">
      {/* Header */}
      <header className="border-b border-surface-600 bg-surface-800/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center glow">
              <Wand2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white tracking-wide">SonicAI Studio</h1>
              <p className="text-xs text-white/40">AI Music Separation & Analysis Suite</p>
            </div>
          </div>

          <nav className="flex items-center gap-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors relative
                  ${activeTab === tab.id
                    ? "bg-brand-600/20 text-brand-400"
                    : "text-white/50 hover:text-white/80 hover:bg-surface-700"
                  }
                `}
              >
                {tab.icon}
                {tab.label}
                {tab.id === "separation" && selectedFile && activeTab !== "separation" && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-brand-500" />
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        <AnimatePresence mode="wait">
          {activeTab === "library" && (
            <motion.div
              key="library"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-8"
            >
              <section>
                <SectionTitle>Cargar Audio</SectionTitle>
                <AudioUploader />
              </section>

              <section>
                <SectionTitle>Biblioteca</SectionTitle>
                <div className="card-dark p-4 min-h-[300px]">
                  <AudioLibrary />
                </div>
                {selectedFile && (
                  <motion.button
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => setActiveTab("separation")}
                    className="mt-3 w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Scissors className="w-4 h-4" />
                    Separar: {selectedFile.original_name}
                  </motion.button>
                )}
              </section>
            </motion.div>
          )}

          {activeTab === "separation" && (
            <motion.div
              key="separation"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto"
            >
              <SectionTitle>Separación de Pistas con IA</SectionTitle>
              <SeparationPanel />
            </motion.div>
          )}

          {activeTab === "analysis" && (
            <motion.div
              key="analysis"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto"
            >
              <SectionTitle>Análisis Musical con IA</SectionTitle>
              <AnalysisPanel />
            </motion.div>
          )}

          {activeTab === "processing" && (
            <motion.div
              key="processing"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto"
            >
              <SectionTitle>Procesamiento de Audio</SectionTitle>
              <ProcessingPanel />
            </motion.div>
          )}

          {activeTab === "mixer" && (
            <motion.div
              key="mixer"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto"
            >
              <SectionTitle>Mixer & Exportar</SectionTitle>
              <MixerPanel />
            </motion.div>
          )}

          {activeTab === "history" && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto"
            >
              <SectionTitle>Historial de Actividad</SectionTitle>
              <HistoryPanel />
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="max-w-2xl mx-auto"
            >
              <SectionTitle>Configuración</SectionTitle>
              <SettingsPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-600 py-4 text-center">
        <p className="text-xs text-white/20">
          SonicAI Studio · Procesamiento 100% local · Sin conexión a internet
        </p>
      </footer>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-semibold text-white/50 uppercase tracking-widest mb-3">
      {children}
    </h2>
  );
}
