# AgentWorks v0.2 — Local AI Virtual Office

Python 3.10+; no third-party Python or Node dependencies. Run `python3 server.py` (Windows: `py server.py`) then open http://127.0.0.1:8765. Stop with Ctrl+C. Default simulation mode is fully local. The previous browser-only v0.1 remains separate; automatic migration is not implemented.

## Demo statis untuk GitHub Pages

Nama pegawai di demo diambil dari daftar bawaan aplikasi setiap kali demo dibangun. Demo menampilkan kantor, aktivitas pegawai, serta editor meja yang menyimpan posisi di browser. Formulir **Beri tugas** memakai kolom pegawai, pertanyaan atau instruksi, dan judul opsional seperti versi lokal. Tugas demo disimpan di sesi tab dan dapat disimulasikan sampai persetujuan. Eksekusi Ollama dan database tetap menggunakan aplikasi Python lokal.

- Buat paket publik dengan `python tools/build_pages.py`. Paket berisi demo, nama pegawai bawaan, JavaScript, CSS, logo Kemenkeu, dan sprite, dengan path relatif agar berjalan di subpath repositori.
- Pratinjau: jalankan `python -m http.server 8766 --bind 127.0.0.1 --directory _site` dan buka `http://127.0.0.1:8766/`.
- Untuk menerbitkan, pilih **Settings → Pages → Source → GitHub Actions** di repositori lalu jalankan workflow **Deploy Virtual Office demo** secara manual.

## Optional OpenCode execution (experimental)
Install and authenticate OpenCode separately; verify `opencode --version` and `opencode models`. Set the employee model to a valid provider/model or leave blank for default.
macOS/Linux: `AGENTWORKS_ENABLE_REAL=1 python3 server.py`
PowerShell: `$env:AGENTWORKS_ENABLE_REAL='1'; py server.py`
Choose OpenCode on a queued task and confirm. The CLI runs in a temporary directory, captures stdout/stderr, and times out after 180 seconds. Output is raw JSON lines, not a fully parsed event stream. Exit status and error events determine review or failed state. Review the deliverable manually. No project source workspace integration yet.

**Security boundary:** the temporary directory is NOT a sandbox. OpenCode inherits your local CLI configuration, tools, credentials and OS permissions. A prompt requesting text-only work is not an enforceable permission policy. Enable real execution only on a trusted machine/account, using trusted skills and non-sensitive tasks, after reviewing OpenCode permissions and plugins. Provider charges and external data transfer are possible. Use an isolated OS account/container for stronger containment. Do not expose the server over a network. No production authentication, cancellation, or multi-process isolation. Stopping the server may leave a CLI process running: inspect before retrying. Task outputs are stored locally and may contain sensitive information. Do not share the data directory indiscriminately.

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
