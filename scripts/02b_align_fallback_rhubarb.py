#!/usr/bin/env python3
"""Fallback alignment when faster-whisper is skipped:
word timings distributed proportionally (by character count) inside each
known VO segment; mouth visemes from real Rhubarb phonetic analysis,
accumulated per speaker across all of that speaker's lines.

Usage: 02b_align_fallback_rhubarb.py --project <name>
If the project already has story_plan.json and the VO is shorter than the
plan duration, the VO master is padded with silence to the plan duration
(e.g. a punchline hold). Shot retiming is done when authoring the plan,
from audio/vo_segments.json — this script does not rewrite shot bounds.
"""
import argparse, json, subprocess
from pathlib import Path
from pydub import AudioSegment

parser = argparse.ArgumentParser()
parser.add_argument("--project", default="contoh-mang-dadang")
args = parser.parse_args()

proj = Path("projects") / args.project
seg_data = json.loads((proj / "audio/vo_segments.json").read_text())
segments = seg_data["segments"]

words = []
for seg_idx, seg in enumerate(segments):
    toks = seg["text"].split()
    weights = [len(t) + 1 for t in toks]
    total = sum(weights); span = seg["end_ms"] - seg["start_ms"]; t = seg["start_ms"]
    for tok, w in zip(toks, weights):
        dur = span * w / total
        words.append({"word": tok, "seg": seg_idx, "start_ms": int(round(t)), "end_ms": int(round(t + dur))})
        t += dur
(proj / "audio/words.json").write_text(json.dumps({"words": words}, indent=2, ensure_ascii=False))
print(f"words: {len(words)}")

tracks = {}
for seg in segments:
    if seg["speaker"] == "narrator":
        continue
    wav = proj / seg["wav"]
    out = subprocess.run(["tools/rhubarb/rhubarb", "-r", "phonetic", "-f", "json", str(wav)],
                         capture_output=True, text=True, check=True).stdout
    cues = tracks.setdefault(seg["speaker"], [])
    for c in json.loads(out)["mouthCues"]:
        cues.append({"start_ms": int(round(c["start"] * 1000)) + seg["start_ms"],
                     "end_ms": int(round(c["end"] * 1000)) + seg["start_ms"], "value": c["value"]})
for speaker, cues in tracks.items():
    cues.sort(key=lambda c: c["start_ms"])
    print(speaker, len(cues), "cues")
(proj / "audio/lipsync.json").write_text(json.dumps({"tracks": tracks}, indent=2))

plan_path = proj / "story_plan.json"
if plan_path.exists():
    plan = json.loads(plan_path.read_text())
    target = plan["meta"]["duration_ms"]
    vo = AudioSegment.from_file(proj / "audio/vo_master.wav")
    if len(vo) < target:
        vo = vo + AudioSegment.silent(duration=target - len(vo), frame_rate=vo.frame_rate)
        vo.export(proj / "audio/vo_master.wav", format="wav")
        print(f"vo_master padded to plan duration: {len(vo)} ms")
    else:
        print(f"vo_master ms {len(vo)} (plan {target} ms, no pad)")
else:
    print(f"vo_master ms {seg_data['duration_ms']} (no story_plan.json yet, no pad)")
