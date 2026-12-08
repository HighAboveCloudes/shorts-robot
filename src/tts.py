"""Voice step: turn script text into a WAV with Kokoro (free, open source, Apache-2.0)."""
import sys, soundfile as sf
from pathlib import Path
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
_k = None
def kokoro():
    global _k
    if _k is None:
        _k = Kokoro(str(ROOT/"models/kokoro-v1.0.onnx"), str(ROOT/"models/voices-v1.0.bin"))
    return _k

def speak(text, out_path, voice="am_onyx", speed=0.95):
    samples, sr = kokoro().create(text, voice=voice, speed=speed, lang="en-us")
    sf.write(out_path, samples, sr)
    return len(samples) / sr

if __name__ == "__main__":
    print(speak(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "am_onyx"))
