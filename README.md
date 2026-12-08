# Motivation Shorts robot (phase 1)

Free pipeline: script JSON -> Kokoro voice -> word timings -> original music + sound effects
-> stock clips / AI images -> Remotion edit -> loudness fix -> MP4 (1080x1920).

## Run
    python -m venv .venv && . .venv/bin/activate && pip install kokoro-onnx soundfile
    (cd editor && npm install)
    # download models/kokoro-v1.0.onnx and models/voices-v1.0.bin from
    # https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
    export PEXELS_API_KEY=... PIXABAY_API_KEY=... CF_ACCOUNT_ID=... CF_API_TOKEN=...   # optional
    python src/build.py scripts/day-001.json

## Script format
Each scene has `lines` (spoken, `*word*` = big gold emphasis), and optionally `footage`
(stock search words) or `image_prompt` (AI image). Without keys, scenes use the animated
background so the robot always produces a video.
