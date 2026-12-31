#!/usr/bin/env python3
"""Extract word-level timestamps (faster-whisper) and 2D mouth visemes (Rhubarb phonetic)."""

import argparse
import json
import shutil
import subprocess
from pathlib import Path
from faster_whisper import WhisperModel


def find_rhubarb() -> str | None:
    local_bin = Path("tools/rhubarb/rhubarb")
    if local_bin.exists():
        return str(local_bin)
    return shutil.which("rhubarb")


def run_whisper(wav_path: Path, model_size: str, language: str) -> list[dict]:
    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(str(wav_path), language=language, word_timestamps=True)
    words = []
    for seg in segments:
        if not seg.words:
            continue
        for w in seg.words:
            words.append({
                "word": w.word.strip(),
                "start_ms": int(round(w.start * 1000)),
                "end_ms": int(round(w.end * 1000)),
            })
    return words


def run_rhubarb_for_segments(proj_dir: Path, segments: list[dict], rhubarb_bin: str) -> dict:
    tracks: dict[str, list[dict]] = {}
    for seg in segments:
        speaker = seg["speaker"]
        wav_path = proj_dir / seg["wav"]
        if not wav_path.exists():
            continue
        cmd = [rhubarb_bin, "-r", "phonetic", "-f", "json", str(wav_path)]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
        data = json.loads(proc.stdout)
        offset_s = seg["start_ms"] / 1000.0
        cues = tracks.setdefault(speaker, [])
        for cue in data.get("mouthCues", []):
            cues.append({
                "start_ms": int(round((cue["start"] + offset_s) * 1000)),
                "end_ms": int(round((cue["end"] + offset_s) * 1000)),
                "value": cue["value"],
            })
    return tracks


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True)
    parser.add_argument("--model", default="small", help="faster-whisper model (tiny/base/small)")
    parser.add_argument("--language", default="id")
    args = parser.parse_args()

    proj_dir = Path("projects") / args.project
    audio_dir = proj_dir / "audio"
    master_wav = audio_dir / "vo_master.wav"
    seg_json = audio_dir / "vo_segments.json"

    words = run_whisper(master_wav, args.model, args.language)
    (audio_dir / "words.json").write_text(
        json.dumps({"words": words}, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"[OK] Saved {len(words)} aligned words to {audio_dir / 'words.json'}")

    rhubarb_bin = find_rhubarb()
    if rhubarb_bin and seg_json.exists():
        seg_data = json.loads(seg_json.read_text(encoding="utf-8"))
        tracks = run_rhubarb_for_segments(proj_dir, seg_data["segments"], rhubarb_bin)
        (audio_dir / "lipsync.json").write_text(
            json.dumps({"tracks": tracks}, indent=2), encoding="utf-8"
        )
        print(f"[OK] Saved Rhubarb visemes for {list(tracks.keys())}")
    else:
        print("[WARN] Rhubarb binary not found; using fallback sample_lipsync.json if present.")


if __name__ == "__main__":
    main()
