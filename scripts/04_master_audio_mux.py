#!/usr/bin/env python3
"""Concat rendered video chunks, mix VO + SFX + BGM ducking (-14 LUFS), and export final MP4."""

import argparse
import json
import subprocess
from pathlib import Path


def run(cmd: list[str]) -> None:
    print("+", " ".join(cmd))
    subprocess.run(cmd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True)
    parser.add_argument("--bgm", default="", help="Optional path to BGM file (mp3/wav)")
    args = parser.parse_args()

    proj_dir = Path("projects") / args.project
    out_dir = proj_dir / "out"
    chunks = sorted(out_dir.glob("chunk_*.mp4"))
    if not chunks:
        raise FileNotFoundError(f"No chunk_*.mp4 found in {out_dir}")

    concat_list = out_dir / "concat.txt"
    concat_list.write_text(
        "\n".join(f"file '{c.resolve()}'" for c in chunks) + "\n", encoding="utf-8"
    )
    video_only = out_dir / "video_concat.mp4"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c", "copy", str(video_only)])

    vo_wav = proj_dir / "audio" / "vo_master.wav"
    final_mp4 = out_dir / f"{args.project}_final_1080x1920.mp4"

    if not vo_wav.exists():
        run(["ffmpeg", "-y", "-i", str(video_only), "-c", "copy", str(final_mp4)])
        print(f"[OK] No VO found; exported video-only -> {final_mp4}")
        return

    plan = json.loads((proj_dir / "story_plan.json").read_text(encoding="utf-8"))
    sfx_items = []
    for shot in plan.get("shots", []):
        for s in shot.get("sfx", []):
            p = Path(s["file"])
            if p.exists():
                sfx_items.append(s)

    inputs = ["-i", str(video_only), "-i", str(vo_wav)]
    has_bgm = bool(args.bgm and Path(args.bgm).exists())
    # [vo] is consumed twice when BGM ducking is on (sidechain key + final
    # mix), and an ffmpeg filter label can only be consumed once: split it.
    vo_chain = "[1:a]aresample=48000,aformat=channel_layouts=stereo"
    vo_chain += ",asplit=2[vo][vo_sc]" if has_bgm else "[vo]"
    filter_parts = [vo_chain]
    mix_labels = ["[vo]"]

    idx = 2
    if has_bgm:
        inputs += ["-stream_loop", "-1", "-i", args.bgm]
        filter_parts.append(
            f"[{idx}:a]aresample=48000,volume=-16dB[bgm_raw];"
            f"[bgm_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=25:release=250[bgm_duck]"
        )
        mix_labels.append("[bgm_duck]")
        idx += 1

    for s in sfx_items:
        inputs += ["-i", s["file"]]
        delay = int(s.get("at_ms", 0))
        gain = float(s.get("gain_db", -10))
        filter_parts.append(
            f"[{idx}:a]aresample=48000,volume={gain}dB,adelay={delay}|{delay}[sfx{idx}]"
        )
        mix_labels.append(f"[sfx{idx}]")
        idx += 1

    if len(mix_labels) > 1:
        filter_parts.append(
            f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0,"
            f"loudnorm=I=-14:TP=-1:LRA=11,aresample=48000[aout]"
        )
    else:
        filter_parts.append("[vo]loudnorm=I=-14:TP=-1:LRA=11,aresample=48000[aout]")

    run([
        "ffmpeg", "-y",
        *inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "0:v:0",
        "-map", "[aout]",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-movflags", "+faststart",
        "-b:a", "192k",
        "-shortest",
        str(final_mp4),
    ])
    print(f"[OK] Mastered final MP4 (-14 LUFS) -> {final_mp4}")


if __name__ == "__main__":
    main()
