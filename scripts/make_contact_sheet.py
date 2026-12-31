#!/usr/bin/env python3
"""Montage proof/QA frames into a labelled contact sheet (PIL only)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

out, frames = Path(sys.argv[1]), sys.argv[2:]
cols, tw = 4, 360
th = tw * 16 // 9
rows = (len(frames) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * (th + 28)), (24, 24, 24))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(frames):
    im = Image.open(f).convert("RGB").resize((tw, th))
    x, y = (i % cols) * tw, (i // cols) * (th + 28)
    sheet.paste(im, (x, y))
    d.text((x + 8, y + th + 6), Path(f).name, fill=(255, 255, 255))
sheet.save(out)
print(f"[OK] contact sheet {sheet.size} -> {out}")
