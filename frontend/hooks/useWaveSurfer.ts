import { useEffect, RefObject } from "react";
import { usePlayerStore } from "@/store/usePlayerStore";

export function useWaveSurfer(containerRef: RefObject<HTMLDivElement>) {
  useEffect(() => {
    if (!containerRef.current) return;

    let destroyed = false;
    let ws: any = null;

    const init = async () => {
      const WaveSurfer = (await import("wavesurfer.js")).default;
      if (destroyed || !containerRef.current) return;

      ws = WaveSurfer.create({
        container: containerRef.current,
        waveColor: "rgba(84, 112, 241, 0.35)",
        progressColor: "rgba(84, 112, 241, 0.85)",
        cursorColor: "rgba(164, 188, 252, 0.9)",
        cursorWidth: 2,
        barWidth: 2,
        barGap: 1,
        barRadius: 3,
        height: 60,
        normalize: true,
        interact: true,
        hideScrollbar: true,
      });

      ws.on("ready", () => {
        if (destroyed) return;
        const store = usePlayerStore.getState();
        store._setDuration(ws.getDuration());
        store._setIsLoading(false);
        store._setIsReady(true);
        ws.setPlaybackRate(store.playbackRate);
        ws.setVolume(store.isMuted ? 0 : store.volume);
        ws.zoom(store.zoomLevel);
        ws.play();
      });

      ws.on("timeupdate", (t: number) => {
        if (!destroyed) usePlayerStore.getState()._setCurrentTime(t);
      });

      ws.on("play", () => {
        if (!destroyed) usePlayerStore.getState()._setIsPlaying(true);
      });

      ws.on("pause", () => {
        if (!destroyed) usePlayerStore.getState()._setIsPlaying(false);
      });

      ws.on("finish", () => {
        if (!destroyed) usePlayerStore.getState()._setIsPlaying(false);
      });

      ws.on("loading", () => {
        if (!destroyed) usePlayerStore.getState()._setIsLoading(true);
      });

      usePlayerStore.getState().setWaveSurfer(ws);
    };

    init();

    return () => {
      destroyed = true;
      ws?.destroy();
      ws = null;
      usePlayerStore.setState({ wavesurfer: null, isReady: false, isPlaying: false });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
