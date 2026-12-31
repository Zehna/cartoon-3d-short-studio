#!/usr/bin/env python3
"""Generates a guaranteed zero-dependency cartoon SFX + acoustic BGM WAV pack in assets/sfx & assets/bgm.
Optionally downloads additional CC0 previews from Freesound if --freesound-query is passed.
"""

import argparse
import math
import random
import struct
import wave
from pathlib import Path

SR = 44100


def write_wav(path: Path, samples: list[float]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s))
            frames.extend(struct.pack("<h", int(v * 32767)))
        wf.writeframes(frames)


def synth_whoosh(dur: float = 0.28) -> list[float]:
    rng = random.Random(42)
    n = int(SR * dur)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / n
        env = math.sin(math.pi * t) ** 1.4
        cutoff = 0.03 + 0.22 * math.sin(math.pi * t)
        noise = rng.uniform(-1.0, 1.0)
        lp = lp + cutoff * (noise - lp)
        out.append(lp * env * 0.85)
    return out


def synth_pop(dur: float = 0.14) -> list[float]:
    n = int(SR * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 28.0)
        freq = 280.0 + 520.0 * math.exp(-t * 40.0)
        phase += 2 * math.pi * freq / SR
        out.append(math.sin(phase) * env * 0.85)
    return out


def synth_boing(dur: float = 0.42) -> list[float]:
    n = int(SR * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 6.5)
        freq = 190.0 + 140.0 * math.sin(t * 26.0) * math.exp(-t * 4.0) + t * 180.0
        phase += 2 * math.pi * freq / SR
        out.append((math.sin(phase) + 0.25 * math.sin(phase * 2)) * env * 0.7)
    return out


def synth_ding(dur: float = 0.65) -> list[float]:
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 5.2)
        s = 0.7 * math.sin(2 * math.pi * 1046.5 * t) + 0.3 * math.sin(2 * math.pi * 2093.0 * t)
        out.append(s * env * 0.75)
    return out


def synth_thud(dur: float = 0.30) -> list[float]:
    rng = random.Random(7)
    n = int(SR * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 14.0)
        freq = 130.0 * math.exp(-t * 12.0) + 42.0
        phase += 2 * math.pi * freq / SR
        s = math.sin(phase) * 0.85 + rng.uniform(-0.25, 0.25) * math.exp(-t * 28.0)
        out.append(s * env * 0.9)
    return out


def synth_birds_ambient(dur: float = 4.0) -> list[float]:
    rng = random.Random(101)
    n = int(SR * dur)
    out = [0.0] * n
    chirp_starts = [0.25, 0.9, 1.55, 2.3, 3.1]
    for st in chirp_starts:
        base_f = rng.choice([2600.0, 3100.0, 3500.0])
        c_len = int(0.18 * SR)
        idx0 = int(st * SR)
        phase = 0.0
        for j in range(c_len):
            if idx0 + j >= n:
                break
            t = j / c_len
            env = math.sin(math.pi * t) ** 2
            freq = base_f + 700.0 * math.sin(t * math.pi * 2.5)
            phase += 2 * math.pi * freq / SR
            out[idx0 + j] += math.sin(phase) * env * 0.25
    return out


def synth_bgm_ceria(dur: float = 16.0) -> list[float]:
    # Warm playful pizzicato-style acoustic loop (C - G - Am - F at 112 BPM)
    n = int(SR * dur)
    out = [0.0] * n
    beat = 60.0 / 112.0
    chords = [
        [261.63, 329.63, 392.00],  # C
        [196.00, 246.94, 392.00],  # G
        [220.00, 261.63, 329.63],  # Am
        [174.61, 220.00, 261.63],  # F
    ]
    melody = [523.25, 587.33, 659.25, 523.25, 783.99, 659.25, 587.33, 523.25]
    total_beats = int(dur / beat)
    for b in range(total_beats):
        t0 = int(b * beat * SR)
        chord = chords[(b // 4) % len(chords)]
        note_len = int(beat * 0.85 * SR)
        # Bass pluck on beat 0 & 2, chord pluck on beat 1 & 3
        freqs = [chord[0] * 0.5] if b % 2 == 0 else chord
        mel = melody[b % len(melody)]
        for j in range(note_len):
            if t0 + j >= n:
                break
            t = j / SR
            env = math.exp(-t * 7.5)
            val = sum(math.sin(2 * math.pi * f * t) for f in freqs) / max(1, len(freqs))
            val += 0.35 * math.sin(2 * math.pi * mel * t) * math.exp(-t * 9.5)
            out[t0 + j] += val * env * 0.32
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out-dir", default="assets")
    args = parser.parse_args()

    base = Path(args.out_dir)
    sfx_dir = base / "sfx"
    bgm_dir = base / "bgm"

    write_wav(sfx_dir / "whoosh.wav", synth_whoosh())
    write_wav(sfx_dir / "pop.wav", synth_pop())
    write_wav(sfx_dir / "boing.wav", synth_boing())
    write_wav(sfx_dir / "ding.wav", synth_ding())
    write_wav(sfx_dir / "thud.wav", synth_thud())
    write_wav(sfx_dir / "birds_ambient.wav", synth_birds_ambient())
    write_wav(bgm_dir / "bgm_ceria.wav", synth_bgm_ceria())

    print(f"[OK] Generated starter SFX pack in {sfx_dir} & BGM loop in {bgm_dir / 'bgm_ceria.wav'}")


if __name__ == "__main__":
    main()
