# AgentWorks v0.2 — Local AI Virtual Office

Python 3.10+; no third-party Python or Node dependencies. Run `python3 server.py` (Windows: `py server.py`) then open http://127.0.0.1:8765. Stop with Ctrl+C. Default simulation mode is fully local. The previous browser-only v0.1 remains separate; automatic migration is not implemented.

## Demo statis untuk GitHub Pages

Demo menggunakan profil fiktif dan hanya menampilkan kantor, aktivitas pegawai, serta editor meja yang menyimpan posisi di browser. Tugas, Ollama, dan database tersedia di aplikasi Python lokal.

- Pratinjau tanpa Python backend: jalankan `python -m http.server 8766 --bind 127.0.0.1 --directory web` dan buka `http://127.0.0.1:8766/demo.html`.
- Paket publik dibuat dengan `python tools/build_pages.py`. Paket berisi demo, JavaScript, CSS, dan sprite, dengan path relatif agar berjalan di subpath repositori.
- Untuk menerbitkan, pilih **Settings → Pages → Source → GitHub Actions** di repositori lalu jalankan workflow **Deploy Virtual Office demo** secara manual.

## Optional OpenCode execution (experimental)
Install and authenticate OpenCode separately; verify `opencode --version` and `opencode models`. Set the employee model to a valid provider/model or leave blank for default.
macOS/Linux: `AGENTWORKS_ENABLE_REAL=1 python3 server.py`
PowerShell: `$env:AGENTWORKS_ENABLE_REAL='1'; py server.py`
Choose OpenCode on a queued task and confirm. The CLI runs in a temporary directory, captures stdout/stderr, and times out after 180 seconds. Output is raw JSON lines, not a fully parsed event stream. Exit status and error events determine review or failed state. Review the deliverable manually. No project source workspace integration yet.

**Security boundary:** the temporary directory is NOT a sandbox. OpenCode inherits your local CLI configuration, tools, credentials and OS permissions. A prompt requesting text-only work is not an enforceable permission policy. Enable real execution only on a trusted machine/account, using trusted skills and non-sensitive tasks, after reviewing OpenCode permissions and plugins. Provider charges and external data transfer are possible. Use an isolated OS account/container for stronger containment. Do not expose the server over a network. No production authentication, cancellation, or multi-process isolation. Stopping the server may leave a CLI process running: inspect before retrying. Task outputs are stored locally and may contain sensitive information. Do not share the data directory indiscriminately.

## Test
`python3 -m unittest discover -s tests -v`
`node --check web/app.js` (optional Node installed)

Runtime availability means the executable was found and explicitly enabled. Authentication is checked by OpenCode when a run starts. Polling is every 2.5 seconds when controls are not focused. No autonomous delegation yet.

CLI reference: https://opencode.ai/docs/cli/commands

## v0.3 — Living Office

Start as before with `python3 server.py`, then visit http://127.0.0.1:8765.
The canvas renders animated walking, seated work, reading, review-room visits and coffee breaks. Task states come from the backend; leisure actions and the office clock are decorative simulations. Select an employee on the map or via the roster. Pause and speed controls affect visuals only. Reduced-motion preference pauses the animation by default. Ten desks are available; additional employees share desk slots. Routing is waypoint-based, not collision-aware; characters can overlap. OpenCode integration remains experimental and unchanged.

## v0.4 — Social Office
Grid A* navigation around furniture, local collision avoidance, simulated conversations and group meetings, optional night lighting. Use Simulasi rapat to trigger a gathering of idle employees. Meetings stop when a participant receives a task. Speech bubbles are scripted, not LLM messages. Navigation can still stall in crowded areas; avoidance is best-effort, not a physical collision guarantee. Shared meeting/desk slots remain limited. Backend and navigation tests passed; browser end-to-end not verified. OpenCode execution remains experimental and unchanged.

## v0.5 — Kemenkeu Edition
- Tema biru dongker, emas, lantai keramik, meja kayu-putih, partisi kaca, lounge dan ruang rapat.
- Edit profil untuk memilih penampilan standar, kacamata, hijab biru, serta warna seragam navy/royal. Pilihan disimpan di SQLite.
- Logo resmi: simpan PNG dari https://www.kemenkeu.go.id/profile/arti-logo sebagai `web/assets/kemenkeu.png`. Unduhan gagal pada lingkungan pengembangan; fallback berupa monogram KK, bukan logo resmi.
- Desain menggunakan Canvas 2D top-down, bukan gambar isometrik statis. Aktivitas sosial masih simulasi. Tidak ada editor tata letak pada versi ini.
- Prototipe lokal, bukan aplikasi resmi Kementerian Keuangan. Jangan gunakan data kedinasan sensitif atau publikasikan sebagai layanan resmi tanpa persetujuan.

## v0.6 — Isometric Kemenkeu Edition

Run `python3 server.py` (Windows: `py server.py`) and open http://127.0.0.1:8765. No extra runtime dependency. A supplied Kemenkeu logo can be placed at `web/assets/kemenkeu.png` for the local preview. This is a non-official prototype.

- `web/isometric.js`: world-to-screen projection and prism/tile drawing.
- `web/theme.js`: tiled floor, walls, furniture and render queue.
- `web/sprites.js`: directional frame selection; six atlases, each 4 columns × 24 rows (six actions, four directions, four frames). Original procedural pixel art, not the photorealistic concept reference.
- `web/office.js`: existing activity state machine and A* world-space navigation; projected selection and shared actor/furniture depth queue.
- `tools/generate_sprites.py`: optional asset regeneration (requires Pillow, not required to run).

Tests: `python -m unittest discover -s tests`, `node tests/test_navigation.cjs`, `node tests/test_isometric.cjs`. HTTP state and new asset endpoints returned 200. Chromium visual test blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR); no verified screenshot. Depth sorting uses an approximate footprint ordering; complex overlaps and collision avoidance are not guaranteed. Directional poses are stylized; idle social activity remains simulated. OpenCode real execution remains untested. Existing database not bundled; back up your v0.5 data before transferring `data/office.sqlite3` while both servers are stopped.

## v0.7 — Visual polish & desk layout editor
- Additional procedural sprite details, desk accessories, tile highlights and nighttime monitor glow.
- Click **Edit tata ruang**, choose a desk, then click a free floor location in the work area. Changes update furniture and navigation obstacles, and are stored in browser localStorage. Reset restores the default layout. Layout is per browser, not included in database exports. Ten desk slots; room boundaries and other furniture remain fixed.
- Visual activities remain simulations; no changes to OpenCode runtime or task lifecycle. Logo remains the supplied asset. Browser visual fidelity and end-to-end interactions need manual verification; this is not an official Kemenkeu application.
- Layout tests: `node tests/test_layout.cjs`.

## Skill lokal dan Hermes

- Di profil pegawai, buka **Edit profil → Tambahkan skill lokal**, pilih skill, lalu simpan. Profil menandai setiap nama sebagai **Tersedia lokal** atau **Belum ditemukan**. Nama lama tetap tersimpan.
- Saat server dimulai, katalog membaca `SKILL.md` dari `skills/`, `~/.config/opencode/skills`, `~/.agents/skills`, dan `~/.codex/skills`. Folder tersembunyi dilewati. Skill harus berupa UTF-8, berukuran maksimal 32 KiB, dan memiliki ID dari `name` di frontmatter. Untuk ID ganda, direktori yang muncul lebih awal dipakai.
- Tambahkan folder tepercaya ke `data/skill-roots.json` sebagai daftar path absolut. Direktori tambahan diprioritaskan sesuai urutan daftar. Di Windows, path Hermes dapat dimasukkan sebagai `"\\\\wsl.localhost\\kali-linux\\home\\cakgup\\.hermes\\skills\\creative\\architecture-diagram"`. Mulai ulang server setelah mengubah sumber atau isi skill. Proses Windows yang menjalankan server harus bisa membaca path WSL.
- Saat pengguna memilih **OpenCode** dan mengonfirmasi, server mengirim instruksi Markdown skill lokal yang dipilih bersama prompt melalui stdin OpenCode. Label yang belum ditemukan dilewati. Simulasi tetap berjalan secara lokal tanpa memanggil OpenCode dan hasil runtime tetap melewati review manusia.
- Integrasi Hermes mendukung instruksi teks di `SKILL.md`. Referensi sampingan, skrip, plugin, MCP, dan runtime Hermes belum terintegrasi. Gunakan skill yang sesuai dengan tugas berbasis teks dan tinjau izin CLI sebelum mengaktifkan eksekusi nyata.

Verifikasi browser mencakup render canvas isometrik, jeda animasi, pembukaan editor tata ruang, pemilihan pegawai, penyimpanan skill setelah halaman dimuat ulang, dan alur tugas simulasi hingga persetujuan. Nama pegawai masih dapat bertumpuk saat avatar berdekatan. Pengiriman instruksi OpenCode diuji dengan proses tiruan.

## Memulai dari browser

1. Di **Beri tugas**, pilih pegawai dan tulis pertanyaan atau instruksi. Saran tugas di bawah nama pegawai mengikuti jabatannya.
2. Pilih **Jalankan tugas** saat runtime nyata tersedia atau **Simpan ke antrean** untuk mengerjakan nanti. Jika instalasi menggunakan mode simulasi, tombolnya bertuliskan **Mulai simulasi**.
3. Ikuti status di **Papan tugas**. Buka **Hasil dan log**, periksa jawabannya, lalu pilih **Setujui hasil** atau **Minta revisi**. Riwayatnya ada di **Tugas selesai**.

Profil menunjukkan jumlah skill yang cocok dengan katalog lokal. Jabatan dan contoh tugas membantu memilih pegawai. Simulasi tidak menghasilkan jawaban, dan OpenCode membutuhkan sumber data yang sesuai untuk pertanyaan terkini.

## Eksekusi lokal dengan Ollama dan ruang empat pegawai

Untuk mengaktifkan Ollama, jalankan layanan Ollama lokal pada port 11434, pastikan model sudah terpasang, lalu buat `data/runtime.json` dengan isi `{"ollamaModel":"qwen3:4b"}`. Mulai ulang Virtual Office. Model menghasilkan jawaban teks berdasarkan instruksi tugas, peran pegawai, dan skill profil yang ditemukan. Panggilan menggunakan API chat lokal tanpa alat, akses proyek, maupun data web langsung. Kesalahan Ollama ditampilkan sebagai tugas gagal. Hasil yang berhasil menunggu persetujuan manusia.

Papan tugas menampilkan teks sementara saat Ollama menulis. Setelah proses selesai, jawaban tersedia melalui **Hasil dan log**. Tugas gagal menampilkan **Detail kegagalan** dan dapat dijalankan kembali melalui **Coba jalankan ulang**. Tugas yang disimpan menggunakan **Simpan ke antrean** menunggu pengguna memilih tombol jalankan.

**Bersihkan papan** memindahkan tugas dalam antrean, gagal, dan selesai ke **Arsip papan** setelah konfirmasi. Tugas berjalan dan hasil yang menunggu persetujuan tetap terlihat. **Pulihkan arsip** mengembalikan tugas beserta status dan hasilnya. **Bersihkan riwayat** menghapus catatan aktivitas lokal setelah konfirmasi. Aktivitas baru tetap dicatat.

Ruang kantor memuat empat pegawai pertama dan empat meja. Profil lain tetap tersimpan untuk riwayat tugas. Tata ruang terbuka memakai susunan meja baru dengan penyimpanan browser tersendiri. Pegawai menghadap ke depan saat berhenti dan mendapat tempat duduk tersendiri di area rapat. Saat jalur bersilangan, avatar menjaga jarak dan berhenti atau mencari rute baru bila jalur tertutup.

Pegawai yang senggang bergiliran membaca, beristirahat, mengobrol, main catur, menonton TV, bernyanyi, atau salat. Area TV, panggung mikrofon, dan tempat salat berada di sisi atas ruangan. Televisi, nyanyian, dan salat ditampilkan sebagai simulasi visual tanpa audio. Editor meja menjaga area tersebut tetap bebas dari meja kerja. Sudut catur menampilkan langkah pembukaan yang sudah ditentukan. **Simulasi catur** langsung mengajak dua pegawai yang tersedia dan tidak mengubah tugas, status Ollama, atau catatan aktivitas. Jika salah satu pemain mendapat tugas, sesi catur berhenti dan avatar kembali mengikuti status tugas.
