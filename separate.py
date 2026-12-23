"""Stem separation for My Singing Band.

Runs a chain of models through audio-separator (the models behind Ultimate
Vocal Remover):

  1. vocals vs music      BS-Roformer
  2. lead vs backing      MelBand Roformer karaoke   (run on the vocals)
  3. instruments          Demucs 6-stem              (run on the music)
                          -> drums, bass, guitar, piano, other

Every split is cached by a fingerprint of the song file, so the same song
is never split twice.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import tempfile
import time
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent
LIBRARY = Path(os.environ.get("STEM_LIBRARY", ROOT / "library"))
MODEL_DIR = Path(os.environ.get("STEM_MODELS", ROOT / "models"))

PRESETS = {
    # best quality (slow on CPU, quick on an RTX card)
    "best": {
        "vocals": "model_bs_roformer_ep_317_sdr_12.9755.ckpt",
        "karaoke": "mel_band_roformer_karaoke_aufr33_viperx_sdr_10.1956.ckpt",
        "instruments": "htdemucs_6s.yaml",
    },
    # 4 instrument stems, slightly cleaner drums/bass, no guitar/piano split
    "clean4": {
        "vocals": "model_bs_roformer_ep_317_sdr_12.9755.ckpt",
        "karaoke": "mel_band_roformer_karaoke_aufr33_viperx_sdr_10.1956.ckpt",
        "instruments": "htdemucs_ft.yaml",
    },
    # quick preview
    "fast": {
        "vocals": "UVR-MDX-NET-Voc_FT.onnx",
        "karaoke": "UVR_MDXNET_KARA_2.onnx",
        "instruments": "htdemucs.yaml",
    },
}

# order = order on stage
SPLIT_VERSION = 2  # bump to ignore library entries made by older, buggy splits

STEM_ORDER = ["lead", "backing", "drums", "bass", "guitar", "piano", "other"]


def fingerprint(path: Path) -> str:
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()[:16]


def song_dir(song_id: str) -> Path:
    return LIBRARY / song_id


def load_meta(song_id: str) -> dict | None:
    p = song_dir(song_id) / "meta.json"
    if p.exists():
        return json.loads(p.read_text())
    return None


def list_songs() -> list[dict]:
    if not LIBRARY.exists():
        return []
    out = []
    for d in LIBRARY.iterdir():
        m = load_meta(d.name) if d.is_dir() else None
        if m and m.get("stems") and m.get("version") == SPLIT_VERSION:
            out.append(m)
    out.sort(key=lambda m: m.get("created", 0), reverse=True)
    return out


_STEM_RE = re.compile(r"\(([^)]+)\)")


def _stem_label(filename: str) -> str:
    """audio-separator names outputs like  song_(Vocals)_model.wav"""
    m = _STEM_RE.findall(Path(filename).stem)
    return m[-1].lower() if m else Path(filename).stem.lower()


def _run(separator, model: str, inp: Path) -> dict[str, Path]:
    separator.load_model(model_filename=model)
    files = separator.separate(str(inp))
    out = {}
    for f in files:
        p = Path(f)
        if not p.is_absolute():
            p = Path(separator.output_dir) / p
        out[_stem_label(p.name)] = p
    return out


def _pick(found: dict[str, Path], *names: str) -> Path | None:
    for n in names:
        for k, v in found.items():
            if k == n or k.startswith(n):
                return v
    return None


def _to_flac(src: Path, dst: Path) -> float:
    """Write a 44.1 kHz stereo FLAC; returns peak level (0 = silent)."""
    data, sr = sf.read(str(src), always_2d=True, dtype="float32")
    if data.shape[1] == 1:
        data = np.repeat(data, 2, axis=1)
    data = data[:, :2]
    if sr != 44100:
        # cheap linear resample; separators already output 44.1k in practice
        n = int(len(data) * 44100 / sr)
        x = np.linspace(0, len(data) - 1, n)
        data = np.stack([np.interp(x, np.arange(len(data)), data[:, c]) for c in range(2)], 1)
    sf.write(str(dst), np.clip(data, -1, 1), 44100, format="FLAC", subtype="PCM_16")
    return float(np.abs(data).max()) if len(data) else 0.0


def split_song(src: Path, title: str, preset: str = "best", progress=lambda pct, msg: None) -> dict:
    song_id = fingerprint(src) + ("" if preset == "best" else f"-{preset}")
    cached = load_meta(song_id)
    if cached and cached.get("stems") and cached.get("version") == SPLIT_VERSION:
        progress(100, "Already split - loaded from your library")
        return cached

    d = song_dir(song_id)
    d.mkdir(parents=True, exist_ok=True)
    models = PRESETS.get(preset, PRESETS["best"])

    if os.environ.get("STEM_MOCK") == "1":
        stems = _mock_split(src, d, progress)
    else:
        stems = _real_split(src, d, models, progress)

    meta = {
        "id": song_id,
        "version": SPLIT_VERSION,
        "title": title,
        "preset": preset,
        "created": time.time(),
        "stems": stems,
    }
    (d / "meta.json").write_text(json.dumps(meta, indent=2))
    progress(100, "Done!")
    return meta


def _real_split(src: Path, d: Path, models: dict, progress) -> list[dict]:
    try:
        from audio_separator.separator import Separator
    except ImportError as e:
        raise RuntimeError(
            "audio-separator is not installed. Run start.bat / start.sh, "
            "or: pip install \"audio-separator[gpu]\""
        ) from e

    work = Path(tempfile.mkdtemp(prefix="stems_"))
    try:
        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        sep = Separator(output_dir=str(work), model_file_dir=str(MODEL_DIR), output_format="WAV")

        progress(5, "Pulling the vocals out (BS-Roformer)...")
        vm = _run(sep, models["vocals"], src)
        vocals = _pick(vm, "vocals")
        music = _pick(vm, "instrumental", "no vocals", "other")
        if not vocals or not music:
            raise RuntimeError(f"Vocal split gave unexpected files: {list(vm)}")

        progress(35, "Splitting lead and backing vocals (karaoke model)...")
        km = _run(sep, models["karaoke"], vocals)
        lead = _pick(km, "vocals", "lead")
        backing = _pick(km, "instrumental", "backing", "no vocals")

        progress(60, "Splitting the band (Demucs)...")
        dm = _run(sep, models["instruments"], music)

        raw = {
            "lead": lead,
            "backing": backing,
            "drums": _pick(dm, "drums"),
            "bass": _pick(dm, "bass"),
            "guitar": _pick(dm, "guitar"),
            "piano": _pick(dm, "piano"),
            "other": _pick(dm, "other"),
        }
        progress(92, "Saving stems...")
        return _save(raw, d)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _save(raw: dict[str, Path | None], d: Path) -> list[dict]:
    stems = []
    for key in STEM_ORDER:
        p = raw.get(key)
        if not p or not Path(p).exists():
            continue
        dst = d / f"{key}.flac"
        peak = _to_flac(Path(p), dst)
        if peak < 0.003:  # effectively silent - e.g. no piano in the song
            dst.unlink(missing_ok=True)
            continue
        stems.append({"key": key, "file": dst.name})
    return stems


def _mock_split(src: Path, d: Path, progress) -> list[dict]:
    """Test mode: fake stems by band-filtering the input (no models needed)."""
    data, sr = sf.read(str(src), always_2d=True, dtype="float32")
    spec = np.fft.rfft(data, axis=0)
    freqs = np.fft.rfftfreq(len(data), 1 / sr)
    bands = {
        "bass": (30, 200), "drums": (2000, 12000), "piano": (200, 600),
        "guitar": (600, 1200), "lead": (1200, 2000), "backing": (400, 900), "other": (12000, 20000),
    }
    raw = {}
    for i, (k, (lo, hi)) in enumerate(bands.items()):
        progress(10 + i * 12, f"(mock) {k}")
        mask = ((freqs >= lo) & (freqs < hi))[:, None]
        y = np.fft.irfft(spec * mask, n=len(data), axis=0).astype("float32")
        p = d / f"_raw_{k}.wav"
        sf.write(str(p), y, sr)
        raw[k] = p
        time.sleep(0.2)
    stems = _save(raw, d)
    for p in d.glob("_raw_*.wav"):
        p.unlink()
    return stems
