# Arsitektur Teknis — Cartoon 3D Short Studio

## 1. Gambaran Besar Pipeline

```mermaid
flowchart TD
    A["1. Brief & Naskah (script.json)"] --> B["2. Voiceover TTS (01_generate_vo.py)"]
    B --> C["3a. faster-whisper (words.json)"]
    B --> D["3b. Rhubarb Lip Sync Phonetic (lipsync.json)"]
    C --> E["4. Shot Compiler (story_plan.json)"]
    D --> E
    E --> F["5a. 3D World Engine (Three.js + Box3 Grounding)"]
    E --> G["5b. 2D Character Rig (Canvas 512px -> Cylindrical Billboard)"]
    E --> H["5c. Virtual Camera Rig (Presets + Raycaster Guard)"]
    F --> I["6. Headless Chromium / SwiftShader (03_render_and_qa.mjs)"]
    G --> I
    H --> I
    I --> J["7. QA Gate (contact_sheet.png + Safe-Zone Overlay)"]
    J -->|"Revisi"| E
    J -->|"Lolos"| K["8. FFmpeg Mastering (VO + SFX + BGM Ducking -14 LUFS -> MP4)"]
```

## 2. Pembagian Tugas Hybrid (VM Muse vs GitHub Actions)

| Tahap | Lokasi Eksekusi | Alasan Teknis |
| --- | --- | --- |
| Naskah, TTS, Whisper, Rhubarb | **VM Muse** | Disk 149 GB persisten menyimpan cache model & pustaka SFX permanen |
| QA Contact Sheet (12–20 frame) | **VM Muse** | Ringan (< 30 detik), cepat untuk iterasi visual |
| Render Draft / Video < 45 detik | **VM Muse (`workers=1`)** | Praktis tanpa push-pull, aman di RAM 7,8 GiB |
| Render Final 1080×1920 (1–2+ menit) | **GitHub Actions (`matrix`)** | Dipecah 4–6 worker paralel (3–6 menit total), bebas risiko OOM VM |

## 3. Kontrak API Engine Browser (`engine/index.html`)
Engine Three.js mengekspos dua fungsi global agar bisa dikendalikan secara deterministik oleh Playwright maupun HyperFrames:
- `window.__initProject({ plan, words, lipsync })`: Membangun dunia 3D, aktor 2D billboard, dan rig kamera.
- `window.__renderAt(timeSec)`: Melompat langsung (*seek*) ke detik tertentu, memperbarui posisi kamera, ekspresi, viseme mulut, caption, lalu memanggil `renderer.render(scene, camera)` secara sinkron.

## 4. Optimasi CPU-Only (SwiftShader)
- `renderer.setPixelRatio(1)` untuk mencegah oversampling 2×/3×.
- Shadow map dibatasi ke `1024×1024` (`PCFSoftShadowMap`).
- Pipeline frame mengirim PNG langsung melalui `stdin` ke FFmpeg (`pipe:0`) tanpa menulis ribuan file gambar ke disk.
