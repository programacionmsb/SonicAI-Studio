import { create } from "zustand";
import { persist } from "zustand/middleware";

type Language = "es" | "en";
type Theme = "dark" | "light";

interface SettingsState {
  language: Language;
  theme: Theme;
  useGpu: boolean;
  defaultModel: string;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: Theme) => void;
  setUseGpu: (v: boolean) => void;
  setDefaultModel: (m: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: "es",
      theme: "dark",
      useGpu: false,
      defaultModel: "htdemucs",
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setUseGpu: (useGpu) => set({ useGpu }),
      setDefaultModel: (defaultModel) => set({ defaultModel }),
    }),
    { name: "sonicai-settings" }
  )
);
