import { create } from "zustand";

export interface PlayerTrack {
  url: string;
  title: string;
  label?: string;
  stemColor?: string;
}

interface PlayerState {
  // WaveSurfer instance (non-serializable — stored as-is in Zustand)
  wavesurfer: any | null;

  // Current track
  track: PlayerTrack | null;

  // Playback state
  isPlaying: boolean;
  isLoading: boolean;
  isReady: boolean;
  currentTime: number;
  duration: number;

  // Settings
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  zoomLevel: number;

  // WaveSurfer registration (called by useWaveSurfer hook on mount)
  setWaveSurfer: (ws: any) => void;

  // Track loading
  loadTrack: (track: PlayerTrack) => void;

  // Playback control
  play: () => void;
  pause: () => void;
  stop: () => void;
  togglePlay: () => void;
  skip: (seconds: number) => void;
  seekTo: (progress: number) => void;

  // Audio settings
  setVolume: (v: number) => void;
  toggleMute: () => void;
  setPlaybackRate: (rate: number) => void;
  setZoomLevel: (z: number) => void;

  // Internal sync (called by WaveSurfer event listeners)
  _setCurrentTime: (t: number) => void;
  _setDuration: (d: number) => void;
  _setIsPlaying: (v: boolean) => void;
  _setIsLoading: (v: boolean) => void;
  _setIsReady: (v: boolean) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  wavesurfer: null,
  track: null,
  isPlaying: false,
  isLoading: false,
  isReady: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
  isMuted: false,
  playbackRate: 1,
  zoomLevel: 30,

  setWaveSurfer: (ws) => {
    const { volume, track } = get();
    ws.setVolume(volume);
    set({ wavesurfer: ws });
    // Load pending track if any
    if (track) ws.load(track.url);
  },

  loadTrack: (track) => {
    const { wavesurfer } = get();
    set({ track, isLoading: true, isReady: false, currentTime: 0 });
    wavesurfer?.load(track.url);
  },

  play: () => get().wavesurfer?.play(),
  pause: () => get().wavesurfer?.pause(),

  stop: () => {
    get().wavesurfer?.stop();
    set({ isPlaying: false, currentTime: 0 });
  },

  togglePlay: () => {
    const { wavesurfer, isPlaying } = get();
    if (!wavesurfer) return;
    isPlaying ? wavesurfer.pause() : wavesurfer.play();
  },

  skip: (seconds) => {
    const { wavesurfer } = get();
    if (!wavesurfer) return;
    const current = wavesurfer.getCurrentTime();
    const dur = wavesurfer.getDuration();
    if (dur > 0) {
      wavesurfer.seekTo(Math.max(0, Math.min((current + seconds) / dur, 1)));
    }
  },

  seekTo: (progress) => get().wavesurfer?.seekTo(progress),

  setVolume: (v) => {
    get().wavesurfer?.setVolume(v);
    set({ volume: v, isMuted: v === 0 });
  },

  toggleMute: () => {
    const { wavesurfer, isMuted } = get();
    wavesurfer?.setMuted(!isMuted);
    set({ isMuted: !isMuted });
  },

  setPlaybackRate: (rate) => {
    get().wavesurfer?.setPlaybackRate(rate);
    set({ playbackRate: rate });
  },

  setZoomLevel: (z) => {
    get().wavesurfer?.zoom(z);
    set({ zoomLevel: z });
  },

  _setCurrentTime: (t) => set({ currentTime: t }),
  _setDuration: (d) => set({ duration: d }),
  _setIsPlaying: (v) => set({ isPlaying: v }),
  _setIsLoading: (v) => set({ isLoading: v }),
  _setIsReady: (v) => set({ isReady: v }),
}));
