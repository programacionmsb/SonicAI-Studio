"""
Pre-descarga todos los modelos al cache local (ai_models/).
Ejecutar una vez antes de usar la app sin internet.
"""
import os
import sys
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HUB_CACHE = ROOT / "ai_models" / "hub"
HUB_CACHE.mkdir(parents=True, exist_ok=True)
os.environ["HUGGINGFACE_HUB_CACHE"] = str(HUB_CACHE)
os.environ["TORCH_HOME"] = str(ROOT / "ai_models" / "torch")

DEMUCS_MODELS = [
    ("htdemucs_ft", "2/4 pistas — base del modelo Voces+Instrumental y FT"),
    ("htdemucs",    "4 pistas   — modelo base"),
    ("htdemucs_6s", "6 pistas   — incluye guitarra y piano"),
    ("mdx_extra",   "4 pistas   — alta calidad vocal (MDX)"),
]

UVR_MODELS = [
    ("Kim_Vocal_2.onnx", "2 pistas — voces+instrumental, rápido (MDX-Net)"),
]


def _ensure_ffmpeg():
    try:
        import imageio_ffmpeg
        tools_bin = ROOT / "tools" / "bin"
        tools_bin.mkdir(parents=True, exist_ok=True)
        ffmpeg_dest = tools_bin / "ffmpeg.exe"
        if not ffmpeg_dest.exists():
            shutil.copy2(imageio_ffmpeg.get_ffmpeg_exe(), ffmpeg_dest)
        tools_bin_str = str(tools_bin)
        if tools_bin_str not in os.environ.get("PATH", ""):
            os.environ["PATH"] = tools_bin_str + os.pathsep + os.environ.get("PATH", "")
    except ImportError:
        pass


def download_demucs(model_name: str, desc: str):
    print(f"\n[Demucs] {model_name} — {desc}")
    print("  Descargando...", end=" ", flush=True)
    try:
        from demucs.api import Separator
        Separator(model=model_name)
        print("OK")
    except Exception as e:
        print(f"ERROR: {e}")


def download_uvr(model_name: str, desc: str):
    print(f"\n[UVR] {model_name} — {desc}")
    print("  Descargando...", end=" ", flush=True)
    try:
        _ensure_ffmpeg()
        from audio_separator.separator import Separator
        uvr_dir = ROOT / "ai_models" / "audio_separator"
        uvr_dir.mkdir(parents=True, exist_ok=True)
        sep = Separator(model_file_dir=str(uvr_dir), log_level=30)
        sep.load_model(model_name)
        print("OK")
    except Exception as e:
        print(f"ERROR: {e}")


if __name__ == "__main__":
    print("=" * 55)
    print("  SonicAI Studio - Descarga de modelos")
    print("=" * 55)

    # Demucs
    try:
        import demucs  # noqa
        print("\n--- Modelos Demucs ---")
        for name, desc in DEMUCS_MODELS:
            download_demucs(name, desc)
    except ImportError:
        print("AVISO: Demucs no instalado, saltando.")

    # UVR / audio-separator
    try:
        import audio_separator  # noqa
        print("\n--- Modelos UVR (audio-separator) ---")
        for name, desc in UVR_MODELS:
            download_uvr(name, desc)
    except ImportError:
        print("AVISO: audio-separator no instalado, saltando.")

    print("\nTodos los modelos descargados. Ya no requieren internet.")
    print(f"Cache Demucs : {HUB_CACHE}")
    print(f"Cache UVR    : {ROOT / 'ai_models' / 'audio_separator'}")
