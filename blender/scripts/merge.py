#!/usr/bin/env python3
"""Gabung frame komposit semua scene jadi picture.mp4 tanpa audio.

Pakai: merge.py PROJECT COMP_DIR OUT.mp4
Mastering audio tetap lokal (di Muse), sama seperti jalur studio Three.js.
"""
import os, subprocess as sp, sys

HOME = os.path.abspath(os.environ.get("SHORTS_HOME") or os.path.join(os.path.expanduser("~"), ".2-5d-skill"))
MOT = os.path.join(HOME, "engine", "motor")
project, comp, out = (os.path.abspath(a) for a in sys.argv[1:4])
r = sp.run([sys.executable, os.path.join(MOT, "monta.py"), project, comp, out,
            "--esc", "1", "--sem-som"],
           env=dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1"))
if r.returncode:
    sys.exit(r.returncode)
probe = sp.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
                "-show_entries", "stream=width,height,nb_read_frames",
                "-of", "csv=p=0", out], capture_output=True, text=True)
print("merged:", out, probe.stdout.strip())
