#!/usr/bin/env python3
"""Final-film QA adapted from the 2.5D staged workflow: size/duration, black or
frozen frames, one-frame flashes, loudness. Uses ffprobe/ffmpeg + PIL only."""
import argparse, json, re, subprocess, sys
from pathlib import Path
from PIL import Image

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--project", required=True)
    ap.add_argument("--file", default="")
    a = ap.parse_args()
    proj = Path("projects") / a.project
    plan = json.loads((proj / "story_plan.json").read_text())
    film = Path(a.file) if a.file else proj / "out" / f"{a.project}_final_1080x1920.mp4"
    if not film.exists(): sys.exit(f"No film yet: {film}")
    probe = json.loads(run(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(film)]).stdout)
    v = next(s for s in probe["streams"] if s["codec_type"]=="video")
    dur = float(probe["format"]["duration"]); bad = []
    print(f"size {v['width']}x{v['height']} codec {v['codec_name']} duration {dur:.3f}s")
    if (v["width"], v["height"]) != (plan["meta"]["width"], plan["meta"]["height"]): bad.append("wrong size")
    if abs(dur - plan["meta"]["duration_ms"]/1000) > 0.15: bad.append("duration off plan")
    # sample every frame tiny via ffmpeg rawvideo pipe
    w,h = 54,96
    raw = subprocess.run(["ffmpeg","-v","error","-i",str(film),"-vf",f"scale={w}:{h}","-f","rawvideo","-pix_fmt","gray","-"],
                         capture_output=True).stdout
    n = len(raw)//(w*h); frames=[raw[i*w*h:(i+1)*w*h] for i in range(n)]
    print(f"frames {n} (plan {plan['meta']['duration_ms']*plan['meta']['fps']//1000})")
    mean = lambda f: sum(f)/len(f)
    diff = lambda x,y: sum(abs(p-q) for p,q in zip(x,y))/len(x)
    black=[i for i,f in enumerate(frames) if mean(f)<8]
    still=[i for i in range(1,n) if diff(frames[i],frames[i-1])==0]
    spikes=[i for i in range(1,n-1) if (m:=min(diff(frames[i],frames[i-1]),diff(frames[i],frames[i+1])))>3 and m>1.6*diff(frames[i-1],frames[i+1])]
    if black: bad.append(f"black frames {black[:10]}")
    if still: bad.append(f"frozen frames {still[:10]}")
    if spikes: print("one-frame jumps to look at (wipe/shake can be normal):", spikes[:12])
    if any(s["codec_type"]=="audio" for s in probe["streams"]):
        e = run(["ffmpeg","-hide_banner","-nostats","-i",str(film),"-af","ebur128=peak=true","-f","null","-"]).stderr.split("Summary:")[-1]
        I = float(re.search(r"I:\s+(-?[\d.]+)", e).group(1)); P = float(re.search(r"Peak:\s+(-?[\d.]+)", e).group(1))
        print(f"loudness {I} LUFS, peak {P} dBTP")
        if not -16 <= I <= -12.5: bad.append("loudness far from -14 LUFS")
        if P > -0.5: bad.append("peak too high")
    else: bad.append("no sound")
    print("PASS" if not bad else "LOOK AT: " + "; ".join(bad))
    return 1 if bad else 0
if __name__ == "__main__": sys.exit(main())
