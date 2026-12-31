#!/usr/bin/env python3
"""Generate Indonesian TTS voiceover per line and stitch vo_master.wav.

Backends:
  --backend edge       (default; edge-tts id-ID via VM proxy+CA, proven v1/v2 path)
  --backend chatterbox (optional; POSTs to a local/self-hosted chatterbox-tts-mcp
                        HTTP endpoint, default http://127.0.0.1:8000/tts — not
                        installed by default, no credentials involved)
"""

import argparse
import asyncio
import json
import os
import ssl
import urllib.request
import aiohttp
from pathlib import Path
import edge_tts
import edge_tts.communicate as _edge_comm
from pydub import AudioSegment

VOICE_MAP = {
    "narrator": "id-ID-ArdiNeural",
    "mang_dadang": "id-ID-ArdiNeural",
    "bu_yati": "id-ID-GadisNeural",
    "bu_siti": "id-ID-GadisNeural",
    "bu_rini": "id-ID-GadisNeural",
    "bu_tuti": "id-ID-GadisNeural",
    "mang_odin": "id-ID-ArdiNeural",
}


async def synth_line(text: str, voice: str, rate: str, pitch: str, out_mp3: Path) -> None:
    ca = os.environ.get("SSL_CERT_FILE")
    if ca:
        _edge_comm.SSL_CTX = ssl.create_default_context(cafile=ca)
    connector = None
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch, proxy=os.environ.get("https_proxy") or os.environ.get("HTTPS_PROXY"), connector=connector)
    await communicate.save(str(out_mp3))


def synth_chatterbox(text: str, endpoint: str, exaggeration: float, out_wav: Path) -> None:
    payload = json.dumps({"text": text, "language": "id", "exaggeration": exaggeration}).encode("utf-8")
    req = urllib.request.Request(endpoint, data=payload, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        out_wav.write_bytes(resp.read())


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True, help="Folder name inside projects/")
    parser.add_argument("--backend", choices=["edge", "chatterbox"], default="edge")
    parser.add_argument("--chatterbox-url", default=os.environ.get("CHATTERBOX_TTS_URL", "http://127.0.0.1:8000/tts"))
    parser.add_argument("--pause-ms", type=int, default=220, help="Pause between lines in ms (v3 suggests 135 for tighter pacing; per-project choice)")
    args = parser.parse_args()

    proj_dir = Path("projects") / args.project
    script_path = proj_dir / "script.json"
    audio_dir = proj_dir / "audio"
    lines_dir = audio_dir / "lines"
    lines_dir.mkdir(parents=True, exist_ok=True)

    script = json.loads(script_path.read_text(encoding="utf-8"))
    master = AudioSegment.silent(duration=0)
    segments = []

    for idx, line in enumerate(script["lines"]):
        speaker = line.get("speaker", "narrator")
        voice = line.get("voice") or VOICE_MAP.get(speaker, "id-ID-ArdiNeural")
        rate = line.get("rate", "+4%")
        pitch = line.get("pitch", "+0Hz")
        mp3_path = lines_dir / f"line_{idx:03d}_{speaker}.mp3"
        wav_path = lines_dir / f"line_{idx:03d}_{speaker}.wav"

        if line.get("silent_ms"):
            # Silent beat (e.g. sign language): no TTS, segment is pure
            # silence; text still becomes the caption translation.
            seg = AudioSegment.silent(duration=int(line["silent_ms"]), frame_rate=48000).set_channels(1)
            seg.export(wav_path, format="wav")
        elif args.backend == "chatterbox":
            synth_chatterbox(line["text"], args.chatterbox_url, float(line.get("exaggeration", 0.65)), wav_path)
            seg = AudioSegment.from_file(wav_path).set_frame_rate(48000).set_channels(1)
        else:
            await synth_line(line["text"], voice, rate, pitch, mp3_path)
            seg = AudioSegment.from_file(mp3_path).set_frame_rate(48000).set_channels(1)
            seg.export(wav_path, format="wav")

        start_ms = len(master)
        master += seg
        end_ms = len(master)
        master += AudioSegment.silent(duration=args.pause_ms)

        segments.append({
            "index": idx,
            "id": line.get("id", f"line_{idx:03d}"),
            "speaker": speaker,
            "text": line["text"],
            "wav": str(wav_path.relative_to(proj_dir)),
            "start_ms": start_ms,
            "end_ms": end_ms,
        })

    master_wav = audio_dir / "vo_master.wav"
    master.export(master_wav, format="wav")
    (audio_dir / "vo_segments.json").write_text(
        json.dumps({"duration_ms": len(master), "segments": segments}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"[OK] Generated {master_wav} ({len(master) / 1000:.2f}s, {len(segments)} lines, backend={args.backend})")


if __name__ == "__main__":
    asyncio.run(main())
