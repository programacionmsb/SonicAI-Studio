import { create } from "zustand";

export interface AudioFile {
  id: number;
  filename: string;
  original_name: string;
  format: string;
  size_bytes: number;
  duration_seconds: number | null;
  sample_rate: number | null;
  bitrate: number | null;
  channels: number | null;
  uploaded_at: string;
}

export type ActiveTab = "library" | "separation" | "analysis" | "processing" | "mixer" | "history" | "settings";

interface AppState {
  // Audio library
  audioFiles: AudioFile[];
  selectedFile: AudioFile | null;
  isUploading: boolean;
  uploadProgress: number;

  // Navigation
  activeTab: ActiveTab;

  setAudioFiles: (files: AudioFile[]) => void;
  addAudioFile: (file: AudioFile) => void;
  removeAudioFile: (id: number) => void;
  setSelectedFile: (file: AudioFile | null) => void;
  setIsUploading: (v: boolean) => void;
  setUploadProgress: (v: number) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

export const useAppStore = create<AppState>((set) => ({
  audioFiles: [],
  selectedFile: null,
  isUploading: false,
  uploadProgress: 0,
  activeTab: "library",

  setAudioFiles: (files) => set({ audioFiles: files }),
  addAudioFile: (file) =>
    set((s) => ({ audioFiles: [file, ...s.audioFiles] })),
  removeAudioFile: (id) =>
    set((s) => ({ audioFiles: s.audioFiles.filter((f) => f.id !== id) })),
  setSelectedFile: (file) => set({ selectedFile: file }),
  setIsUploading: (v) => set({ isUploading: v }),
  setUploadProgress: (v) => set({ uploadProgress: v }),
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
