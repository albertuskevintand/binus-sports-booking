# Cara memakai folder ini dengan Claude Code

1. Ekstrak zip ini, misalnya ke `C:\Users\<nama>\Documents\binus-sports-booking`.
2. Install Node.js 20+ dari https://nodejs.org dan Claude Code
   (https://docs.claude.com/en/docs/claude-code), atau pakai aplikasi Claude desktop (tab Code).
3. Buka folder hasil ekstrak di Claude Code, lalu ketik:

   > Baca CLAUDE.md dan PRD.md, lalu bangun aplikasinya sesuai urutan pengerjaan.
     Asset ada di folder assets.

4. Saat Claude Code minta data Supabase, buat project di https://supabase.com,
   jalankan isi `docs/supabase-schema.sql` di SQL Editor, lalu isi `.env.local`
   dengan Project URL dan Publishable key.
5. Kalau sudah jadi: push ke GitHub, lalu import repo di https://vercel.com dan
   isi Environment Variables yang sama.

Isi folder:
- `PRD.md` – spesifikasi lengkap aplikasi
- `CLAUDE.md` – instruksi singkat yang otomatis dibaca Claude Code
- `assets/` – gambar dari Figma (logo, foto, gambar bola) + screenshot desain di `assets/design/`
- `docs/` – pseudocode, IPO chart, dan skema database Supabase
