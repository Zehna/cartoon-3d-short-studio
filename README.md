# Cartoon 3D Short Studio

Studio video kartun vertikal 9:16 (1080x1920, 30fps): karakter 2D
billboard/ber-sendi di dunia 3D Three.js, dirender deterministik
frame demi frame lewat Chromium headless (SwiftShader) + FFmpeg.
Tanpa AI video generator.

Workflow produksi bertahap: naskah -> voiceover -> shot plan ->
proof stills -> draft -> render final -> QA -> mastering audio
-14 LUFS. Render final bisa dipecah paralel per chunk frame lewat
GitHub Actions (`.github/workflows/render-matrix.yml`, workflow
dispatch manual: pilih proyek dan jumlah chunk).

## Render lokal

```bash
npm ci
npx playwright install chromium
node scripts/03_render_and_qa.mjs --project contoh-mang-dadang --mode proof
node scripts/03_render_and_qa.mjs --project contoh-mang-dadang --mode render --chunk 1/1
```

Chunk video hasil render ada di `projects/<nama>/out/chunk_XX.mp4`.
Penggabungan chunk + mixing VO/SFX/BGM dilakukan
`scripts/04_master_audio_mux.py` (butuh file audio proyek dan
aset SFX/BGM hasil `scripts/00_generate_and_fetch_sfx.py`).

## Kredit dan lisensi

Workflow bertahap dan sebagian fondasi diadaptasi dari
"Historias em codigo" oleh LABS (github.com/paullabs).
Lihat `LICENSE`: bebas dipakai termasuk untuk video monetisasi
dan klien, dengan kredit ke github.com/paullabs; tidak boleh
dijual; pemberitahuan lisensi tidak boleh dihapus.

## Blender 2.5D (folder `blender/`)

Jalur kedua: engine historias em codigo (paullabs) lewat skill 2-5d-skill,
karakter 2D di set 3D Blender Cycles. Render final utama di Google Colab GPU,
GitHub Actions workflow `render-blender` untuk render paralel per scene (CPU)
sebagai cadangan. Detail di `blender/README.md`.
