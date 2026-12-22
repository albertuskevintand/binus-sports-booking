# Instruksi untuk Claude Code

- Spesifikasi lengkap ada di `PRD.md`. Baca seluruhnya sebelum menulis kode, lalu ikuti
  bagian "13. Urutan Pengerjaan".
- Gambar desain Figma (acuan tampilan) ada di `assets/design/`. Buka gambarnya untuk
  mencocokkan layout, ukuran huruf, dan jarak.
- Asset yang dipakai di web ada di `assets/images/` dan `assets/facilities/`. Salin ke
  `public/images/` dan `public/facilities/`. `assets/extra/` hanya cadangan (tidak wajib dipakai).
- Konteks tugas: `docs/pseudocode.txt` (alur yang harus diikuti), `docs/IPO_chart.drawio`,
  dan skema database yang sudah diuji `docs/supabase-schema.sql`.
- Bahasa: label tampilan bahasa Inggris seperti Figma; pesan error/sukses dan status
  (Aktif/Selesai/Dibatalkan, Tersedia/Terisi/Tidak Tersedia) bahasa Indonesia sesuai pseudocode.
  Komentar kode dan README dalam bahasa Indonesia.
- Pemilik proyek adalah mahasiswa yang masih belajar: jelaskan langkah yang perlu ia lakukan
  sendiri (membuat akun Supabase/Vercel, mengisi `.env.local`) dengan sederhana.
- Sebelum menyatakan selesai, jalankan `npm run lint` dan `npm run build`.
