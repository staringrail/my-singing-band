#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PY=${PYTHON:-python3}
if [ ! -d .venv ]; then
  echo "First run: setting things up. This takes a few minutes, once."
  $PY -m venv .venv
  . .venv/bin/activate
  pip install --upgrade pip
  if command -v nvidia-smi >/dev/null; then
    pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124
  fi
  pip install -r requirements.txt
else
  . .venv/bin/activate
fi
command -v ffmpeg >/dev/null || echo "NOTE: ffmpeg not found. MP3 splitting needs it (brew install ffmpeg)."
python server.py
