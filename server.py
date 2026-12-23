"""My Singing Band - local server.

    python server.py            -> http://localhost:8765
"""
from __future__ import annotations

import importlib
import os
import shutil
import tempfile
import threading
import uuid
import webbrowser
from pathlib import Path

import uvicorn
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

import separate

ROOT = Path(__file__).resolve().parent
app = FastAPI(title="My Singing Band")
JOBS: dict[str, dict] = {}


def setup_state() -> str | None:
    """How the installed app's splitter download is going: installing, ready or
    failed. None when run from source."""
    p = os.environ.get("STEM_SETUP")
    if not p:
        return None
    try:
        return Path(p).read_text().strip()
    except OSError:
        return "failed"


def splitter_problem() -> str | None:
    state = setup_state()
    if state == "installing":
        return "The song splitter is still downloading. This happens once; the demo song works in the meantime."
    if state == "failed":
        return "The song splitter didn't install. Check your internet connection, then close and restart My Singing Band."
    return None


@app.get("/api/health")
def health():
    if splitter_problem():
        return {"ok": True, "separator": False, "gpu": False, "setup": setup_state(),
                "message": splitter_problem(), "presets": list(separate.PRESETS)}
    importlib.invalidate_caches()  # it may have been installed since we started
    try:
        import audio_separator  # noqa: F401
        sep = True
    except ImportError:
        sep = os.environ.get("STEM_MOCK") == "1"
    gpu = False
    try:
        import torch
        gpu = bool(torch.cuda.is_available())
    except Exception:
        pass
    return {"ok": True, "separator": sep, "gpu": gpu, "setup": setup_state(), "presets": list(separate.PRESETS)}


@app.get("/api/songs")
def songs():
    return separate.list_songs()


@app.get("/api/songs/{song_id}")
def song(song_id: str):
    m = separate.load_meta(song_id)
    if not m:
        raise HTTPException(404, "Unknown song")
    return m


@app.delete("/api/songs/{song_id}")
def delete_song(song_id: str):
    d = separate.song_dir(song_id)
    if d.resolve().parent != separate.LIBRARY.resolve() or not d.exists():
        raise HTTPException(404, "Unknown song")
    shutil.rmtree(d)
    return {"ok": True}


@app.get("/stems/{song_id}/{name}")
def stem_file(song_id: str, name: str):
    p = (separate.song_dir(song_id) / name).resolve()
    if p.parent != separate.song_dir(song_id).resolve() or not p.exists():
        raise HTTPException(404)
    return FileResponse(p, media_type="audio/flac")


@app.post("/api/split")
async def split(file: UploadFile = File(...), preset: str = Form("best")):
    if splitter_problem():
        raise HTTPException(503, splitter_problem())
    suffix = Path(file.filename or "song.mp3").suffix or ".mp3"
    tmpdir = Path(tempfile.mkdtemp(prefix="upload_"))
    src = tmpdir / f"song{suffix}"
    with open(src, "wb") as f:
        shutil.copyfileobj(file.file, f)
    title = Path(file.filename or "Song").stem

    job_id = uuid.uuid4().hex[:10]
    JOBS[job_id] = {"pct": 0, "msg": "Starting...", "done": False, "error": None, "song": None}

    def progress(pct, msg):
        JOBS[job_id].update(pct=pct, msg=msg)

    def run():
        try:
            JOBS[job_id]["song"] = separate.split_song(src, title, preset, progress)
        except Exception as e:  # surfaced to the page
            JOBS[job_id]["error"] = str(e)
        finally:
            JOBS[job_id]["done"] = True
            shutil.rmtree(tmpdir, ignore_errors=True)

    threading.Thread(target=run, daemon=True).start()
    return {"job": job_id}


@app.get("/api/jobs/{job_id}")
def job(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(404)
    return JOBS[job_id]


app.mount("/", StaticFiles(directory=ROOT / "static", html=True), name="static")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8765))
    if os.environ.get("NO_BROWSER") != "1":
        threading.Timer(1.5, lambda: webbrowser.open(f"http://localhost:{port}")).start()
    print(f"\n  My Singing Band running at  http://localhost:{port}\n")
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")
