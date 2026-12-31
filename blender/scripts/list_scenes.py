#!/usr/bin/env python3
"""Cetak daftar scene proyek sebagai JSON untuk matrix GitHub Actions."""
import json, re, sys

text = open(sys.argv[1] + "/plano.py", encoding="utf-8").read()
block = text.split("CLIPES = dict(", 1)[1]
scenes = re.findall(r"^\s{4}([A-Za-z]\w*)=dict\(q=\(", block, re.M)
print(json.dumps(scenes))
