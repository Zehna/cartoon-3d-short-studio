# 2-5d render paralel (Blender + GitHub Actions)

Render engine **historias em codigo by paullabs** (github.com/paullabs/historias-em-codigo)
lewat skill 2-5d-skill: karakter kartun 2D di set 3D Blender Cycles, vertikal 1080x1920.
Engine bebas dipakai termasuk monetisasi, tidak boleh dijual, kredit dan lisensi
(`skill/LICENSE`) tetap menempel di setiap salinan.

Pembagian kerja:

- **Muse (lokal)** — cerita, voiceover, shot plan, proof, mastering audio, QA.
- **Google Colab GPU** — render final utama (Blender Cycles memakai GPU T4).
- **GitHub Actions (repo ini)** — render paralel per scene di CPU sebagai cadangan:
  matrix satu job per scene, lalu job merge menggabung frame jadi `picture.mp4`
  tanpa audio. Mastering tetap lokal.

Cara jalan: tab Actions > render-blender > Run workflow, pilih proyek dan mode
`proof` (1 frame per scene, uji cepat) atau `final` (semua frame per scene).
Push ke `main` dengan penanda `[render-blender]` di pesan commit menjalankan uji proof.

Catatan: repo publik membuat naskah dan shot plan proyek yang di-push terbaca siapa saja.
Jangan push proyek yang belum tayang kalau tidak mau bocor.
