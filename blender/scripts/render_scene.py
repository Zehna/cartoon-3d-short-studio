#!/usr/bin/env python3
"""Render satu scene proyek 2-5d-skill (untuk matrix GitHub Actions / worker paralel).

Pakai: render_scene.py PROJECT SCENE MODE
  MODE=proof  satu frame tengah scene (uji cepat)
  MODE=final  semua frame scene pada kualitas final (esc 50, 8 samples),
              lalu komposit karakter -> _final/comp/SCENE/q####.jpg

Butuh env BLENDER (path binary Blender 5+) dan engine terpasang di
~/.2-5d-skill (short.py setup --install). Jalankan dengan Python venv engine.
"""
import os, re, subprocess as sp, sys, time

HOME = os.path.abspath(os.environ.get("SHORTS_HOME") or os.path.join(os.path.expanduser("~"), ".2-5d-skill"))
MOT = os.path.join(HOME, "engine", "motor")
ENV = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1")


def main():
    project, scene, mode = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3]
    sys.path[:0] = [MOT, project]
    import plano
    if scene not in plano.CLIPES:
        sys.exit(f"Scene {scene} tidak ada. Pilihan: {', '.join(plano.CLIPES)}")
    first, last = plano.CLIPES[scene]["q"]
    # final: pangkas overlap transisi seperti short.py ranges()
    for e in getattr(plano, "EMENDAS", []):
        if e[1] == scene:
            first = max(first, e[2] - 8)
        if e[0] == scene:
            last = min(last, e[2] + 8)
    if mode == "proof":
        mid = (first + last) // 2
        short = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "skill", "scripts", "short.py")
        t0 = time.time()
        r = sp.run([sys.executable, short, "proof", project, f"{scene}:{mid}"], env=ENV)
        print(f"proof {scene}:{mid} selesai {time.time()-t0:.1f} detik")
        return r.returncode
    if mode != "final":
        sys.exit("MODE harus proof atau final")
    blender = os.environ.get("BLENDER") or "blender"
    out = os.path.join(project, "_final")
    comp = os.path.join(out, "comp")
    os.makedirs(os.path.join(comp, scene), exist_ok=True)
    rg = f"{first}-{last}"
    t0 = time.time()
    r = sp.run([blender, "-b", "--factory-startup", "-P", "cena3.py", "--",
                project, scene, os.path.join(out, scene), "50", "8", rg],
               cwd=MOT, env=ENV, stdin=sp.DEVNULL)
    if r.returncode:
        return r.returncode
    print(f"set {scene} {rg}: {time.time()-t0:.1f} detik")
    workers = max(2, min(6, (os.cpu_count() or 4) // 2))
    r = sp.run([sys.executable, "compoe.py", project, scene, rg, "1", out, comp, str(workers)],
               cwd=MOT, env=ENV)
    n = len([f for f in os.listdir(os.path.join(comp, scene)) if f.endswith(".jpg")])
    print(f"scene {scene} ok: {n} frame komposit, total {time.time()-t0:.1f} detik")
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
