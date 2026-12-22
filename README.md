# BINUS @Malang Sports Hall Booking System

Aplikasi web untuk booking fasilitas olahraga di **BINUS @Malang Multifunction Sports Hall**
(Basketball, Volleyball, Futsal, Badminton Court). Dibuat untuk tugas AOL *Program Design Method*,
mengikuti desain Figma (`assets/design/`), IPO chart (`docs/IPO_chart.drawio`), dan pseudocode
(`docs/pseudocode.txt`). Spesifikasi lengkap ada di `PRD.md`.

**Teknologi:** Next.js 16 (App Router, TypeScript, Tailwind CSS 4) + Supabase (PostgreSQL + Auth),
di-deploy ke Vercel.

## Daftar Isi

1. [Fitur](#fitur)
2. [Cara Menjalankan (langkah demi langkah)](#cara-menjalankan-langkah-demi-langkah)
3. [Deploy ke Vercel](#langkah-7--deploy-ke-vercel-agar-bisa-dibuka-online)
4. [Alur Demo untuk Presentasi](#alur-demo-untuk-presentasi)
5. [Pemetaan ke Pseudocode & IPO Chart](#pemetaan-ke-pseudocode--ipo-chart)
6. [Struktur Folder](#struktur-folder)
7. [Checklist Pengujian](#checklist-pengujian-kriteria-selesai-prd-bagian-12)
8. [Masalah yang Sering Terjadi](#masalah-yang-sering-terjadi)

---

## Fitur

| Peran | Bisa apa |
| --- | --- |
| Pengunjung (belum login) | Lihat Home, daftar akun, login |
| User (Mahasiswa / Dosen / Staf) | Pilih fasilitas, cek ketersediaan per jam (diperbarui otomatis tiap 15 detik), booking, lihat riwayat (cari & filter), lihat detail, batalkan booking |
| Admin | Semua fitur user + jadwal harian semua fasilitas, tutup/buka slot, batalkan booking user, kelola fasilitas, ubah role user, laporan harian & bulanan (bisa dicetak / disimpan PDF) |

Aturan bisnis utama (lihat `PRD.md` bagian 3). Aturan yang penting **dicek di database**
(fungsi SQL `create_booking` dan `cancel_booking`), jadi tidak bisa diakali dari tampilan:

- Jam operasional 06.00 - 19.00 WIB, booking per slot 1 jam (13 slot: 06.00 sampai 18.00).
- Satu fasilitas tidak bisa dibooking dua orang pada tanggal + slot yang sama.
- Satu user hanya boleh booking satu fasilitas per slot.
- Tidak bisa booking tanggal/jam yang sudah lewat. Pembatalan hanya boleh sebelum jam main dimulai.
- Tidak ada batas jumlah booking per user.
- Semua waktu memakai zona **Asia/Jakarta (WIB)**, walaupun server Vercel memakai UTC.

> Di pseudocode tertulis "username". Di aplikasi ini username = **alamat email** yang dipakai saat mendaftar.

---

## Cara Menjalankan (langkah demi langkah)

Ikuti langkah di bawah secara berurutan. Jika ada yang gagal, lihat
[Masalah yang Sering Terjadi](#masalah-yang-sering-terjadi).

### Langkah 1 — Siapkan komputer

1. Instal **Node.js** versi LTS (minimal versi 20.9) dari <https://nodejs.org>.
   Cek di terminal dengan perintah `node -v`.
2. Buka folder proyek ini di terminal. Di VS Code: menu **Terminal → New Terminal**.
3. Instal semua paket yang dibutuhkan:

   ```bash
   npm install
   ```

### Langkah 2 — Buat database di Supabase

1. Buka <https://supabase.com> → **Start your project** → masuk (paling mudah dengan akun GitHub).
2. Klik **New project**, lalu isi:
   - **Name**: bebas, misalnya `binus-sports-hall`
   - **Database Password**: klik *Generate a password*, lalu **simpan** password ini di tempat aman
   - **Region**: pilih **Southeast Asia (Singapore)** (paling dekat dengan Indonesia)

   Klik **Create new project**, tunggu sekitar 2 menit sampai project siap.
3. Buat tabel dan fungsi database: menu kiri **SQL Editor** → **New query** → salin **seluruh** isi file
   `docs/supabase-schema.sql` → tempel → klik **Run**. Jika berhasil muncul tulisan
   *Success. No rows returned*.
   > Cukup dijalankan **satu kali**. Jika dijalankan lagi akan muncul error "already exists",
   > artinya tabel sudah ada (tidak apa-apa).
4. Ambil alamat dan kunci project: klik tombol **Connect** di bagian atas dashboard →
   tab **App Frameworks** → pilih **Next.js**. Di sana terlihat dua nilai yang kita butuhkan:
   - `NEXT_PUBLIC_SUPABASE_URL`, contoh `https://abcdefghijklmnop.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, diawali `sb_publishable_...`

   Nilai yang sama juga ada di **Project Settings → API Keys**. Jika project Anda hanya punya
   *anon key* lama (diawali `eyJ...`), kunci itu juga bisa dipakai.
   > **Jangan** memakai *secret key* / *service_role key* di aplikasi ini.

### Langkah 3 — Isi file `.env.local`

1. Salin file `.env.example` menjadi `.env.local` (di folder yang sama):
   - Windows (PowerShell): `Copy-Item .env.example .env.local`
   - macOS / Linux: `cp .env.example .env.local`
2. Buka `.env.local`, lalu isi dengan nilai dari Langkah 2:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxx
   ALLOWED_EMAIL_DOMAINS=
   ```

   `ALLOWED_EMAIL_DOMAINS` boleh dikosongkan (semua email boleh mendaftar). Isi misalnya
   `binus.ac.id` jika hanya email kampus yang boleh mendaftar (beberapa domain dipisah koma).
3. File `.env.local` **tidak ikut** ter-upload ke GitHub (sudah diatur di `.gitignore`).

### Langkah 4 — Atur konfirmasi email di Supabase

Secara bawaan Supabase mewajibkan user mengklik link konfirmasi di email sebelum bisa login.
Layanan email bawaan Supabase sangat terbatas (hanya mengirim ke email anggota tim project dan
hanya beberapa email per jam), jadi untuk tugas dan demo **paling mudah dimatikan**:

1. Menu **Authentication → Sign In / Providers** → bagian **Email**.
2. Matikan **Confirm email**, lalu klik **Save**.

Sekarang user yang baru mendaftar langsung masuk tanpa perlu membuka email.

<details>
<summary>Ingin tetap memakai konfirmasi email?</summary>

Biarkan **Confirm email** menyala, lalu buka **Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000` (nanti ganti dengan alamat Vercel)
- **Redirect URLs**: tambahkan `http://localhost:3000/**` dan `https://nama-app.vercel.app/**`

Setelah mendaftar, user membuka link di email (sebaiknya di browser yang sama) dan diarahkan
kembali ke aplikasi. Agar email bisa dikirim ke siapa saja, atur *Custom SMTP* di
**Project Settings → Authentication**.

</details>

### Langkah 5 — Jalankan aplikasi

```bash
npm run dev
```

Buka <http://localhost:3000>. Jika muncul kotak **"Database belum terhubung"**, periksa isi
`.env.local`, hentikan server dengan `Ctrl + C`, lalu jalankan `npm run dev` lagi.

### Langkah 6 — Jadikan akun Anda admin

1. Daftar akun lewat halaman **Register** (<http://localhost:3000/register>).
2. Di Supabase buka **SQL Editor → New query**, tempel perintah ini (ganti emailnya), lalu **Run**:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'email.anda@binus.ac.id');
   ```

3. Refresh halaman web. Menu **ADMIN** akan muncul di navbar.
   Admin berikutnya bisa diangkat langsung dari **ADMIN → User → Jadikan Admin**.

### Langkah 7 — Deploy ke Vercel (agar bisa dibuka online)

1. Upload proyek ke GitHub. Buat repository baru yang kosong di <https://github.com/new>, lalu
   jalankan di terminal (ganti `USERNAME/NAMA-REPO` sesuai repository Anda):

   ```bash
   git init
   git add .
   git commit -m "BINUS Sports Hall Booking System"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```

2. Buka <https://vercel.com> → masuk dengan GitHub → **Add New… → Project** → pilih repository
   tadi → **Import**. Framework otomatis terdeteksi sebagai Next.js.
3. Buka bagian **Environment Variables**, tambahkan nilai yang sama seperti di `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   (dan `ALLOWED_EMAIL_DOMAINS` jika dipakai).
4. Klik **Deploy** dan tunggu sampai selesai. Anda mendapat alamat seperti
   `https://nama-app.vercel.app`.
5. Kembali ke Supabase → **Authentication → URL Configuration**: ganti **Site URL** dengan alamat
   Vercel tadi, dan tambahkan `https://nama-app.vercel.app/**` di **Redirect URLs**.

> Jika environment variable diubah setelah deploy, buka tab **Deployments** di Vercel →
> titik tiga pada deploy terakhir → **Redeploy**. Setiap `git push` berikutnya otomatis
> membuat deploy baru.

### Perintah yang tersedia

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan aplikasi saat pengembangan di <http://localhost:3000> |
| `npm run build` | Membuat versi produksi (dipakai juga oleh Vercel) |
| `npm start` | Menjalankan hasil `npm run build` |
| `npm run lint` | Memeriksa kualitas kode dengan ESLint |

---

## Alur Demo untuk Presentasi

1. Buka **Home** → klik **Book Now**.
2. Pilih **Futsal**. Karena belum login, Anda diarahkan ke Login dengan pesan
   "Hanya user terdaftar yang dapat melakukan reservasi".
3. Daftar akun di **Register** → otomatis login → kembali ke halaman **Book Facility** → pilih **Futsal**.
4. Pilih tanggal besok, klik slot **10.00 - 11.00** di panel *Ketersediaan* (atau pilih di dropdown),
   pilih **Activity Type**, lalu klik **CREATE BOOKING**.
5. Muncul modal **Booking Details** dengan banner "Booking berhasil dibuat!" (Booking ID `BK-0001`).
6. Buka jendela Incognito, login sebagai user lain, buka Futsal besok: slot 10.00 tampil **Terisi**.
   Panel ketersediaan di jendela pertama juga berubah sendiri dalam 15 detik.
7. Di **Booking History**: cari `1` atau `BK-0001`, coba filter status, klik **View Details**,
   lalu **Cancel → Yes**. Slot kembali **Tersedia**.
8. Login sebagai admin → menu **ADMIN**: Jadwal & Booking (tutup/buka slot, batalkan booking),
   Fasilitas, Laporan (harian/bulanan, **Cetak / PDF**), dan User (ubah role).

---

## Pemetaan ke Pseudocode & IPO Chart

Cari komentar `// Proses N:` di kode untuk menemukan bagian yang mengikuti pseudocode.

| Pseudocode | Halaman | File kode |
| --- | --- | --- |
| Proses 1: User Login | `/login` | `src/app/actions/auth.ts` → `login()` |
| Proses 2: Sports Facility Booking | `/book/[slug]` | `src/app/actions/booking.ts` → `createBooking()` → SQL `create_booking` |
| Proses 3: Facility Availability Checking | panel *Ketersediaan* di `/book/[slug]` | `src/app/api/availability/route.ts` → SQL `get_availability`, tampilan di `src/app/book/[slug]/booking-form.tsx` |
| Proses 4: Booking Cancellation | `/history` (modal Cancel) | `src/app/actions/booking.ts` → `cancelBooking()` → SQL `cancel_booking` |
| Proses 5: Daily Reservation Report Generation | `/admin/reports` | `src/lib/reports.ts` → `summarize()`, tampilan di `src/app/admin/reports/page.tsx` |

| IPO Chart | Implementasi |
| --- | --- |
| 1. Login | halaman `/login`, `login()` |
| 2. Logout | menu **LOGOUT** di navbar, `logout()` di `src/app/actions/auth.ts` |
| 3. Lihat daftar fasilitas | halaman `/book` |
| 4. Cek ketersediaan fasilitas | panel *Ketersediaan* + `GET /api/availability?facility=&date=` |
| 5. Validasi booking | fungsi SQL `create_booking` (dan validasi awal di `createBooking()`) |
| 6. Buat booking | `createBooking()` |
| 7. Buat konfirmasi booking | modal **Booking Details** dengan banner "Booking berhasil dibuat!" |
| 8. Batalkan booking | modal Cancel di `/history`, `cancelBooking()` |
| 9. Lihat riwayat booking | halaman `/history` (cari & filter status) |
| 10. Lihat jadwal harian fasilitas | `/admin` (tab Jadwal & Booking) |
| 11. Kelola fasilitas olahraga | `/admin/facilities` |
| 12. Kelola jadwal operasional | `/admin` → **Tutup slot** / **Buka lagi** |
| 13. Kelola data booking | `/admin` → **Batalkan** booking user + tabel semua booking |
| 14. Buat laporan reservasi harian | `/admin/reports?type=daily&date=YYYY-MM-DD` |
| 15. Buat laporan pemakaian bulanan | `/admin/reports?type=monthly&month=YYYY-MM` |
| 16. Lihat laporan | `/admin/reports` + tombol **Cetak / PDF** |

---

## Struktur Folder

```text
src/
├─ app/                      Halaman (Next.js App Router)
│  ├─ page.tsx               Home
│  ├─ login/  register/      Login dan daftar akun
│  ├─ book/                  Pilih fasilitas dan form booking
│  ├─ history/               Booking History + modal detail & cancel
│  ├─ admin/                 Panel admin (jadwal, fasilitas, laporan, user)
│  ├─ actions/               Server Actions: auth.ts, booking.ts, admin.ts
│  ├─ api/availability/      Route Handler ketersediaan slot
│  └─ auth/callback/         Penerima link konfirmasi email Supabase
├─ components/               Navbar, modal, notifikasi (toast), dll.
├─ lib/                      Helper: Supabase, waktu WIB, format, laporan
└─ proxy.ts                  Memperbarui sesi login di setiap request
docs/                        Pseudocode, IPO chart, skema database
public/                      Gambar yang dipakai web
AGENTS.md                    Dibuat otomatis oleh Next.js untuk asisten AI (biarkan saja)
```

---

## Checklist Pengujian (Kriteria Selesai PRD bagian 12)

Siapkan dua akun user biasa (A dan B) dan satu akun admin.

| # | Uji | Hasil yang diharapkan |
| --- | --- | --- |
| 1 | Daftar akun baru, logout, login lagi | Berhasil, muncul notifikasi "Login berhasil" |
| 2 | User A booking **Futsal besok 10.00** | Modal "Booking berhasil dibuat!", di History tampil `BK - 0001` status **Aktif** |
| 3 | User B membuka Futsal besok | Slot 10.00 tampil **Terisi** (jika dipaksa: "Slot sudah dibooking") |
| 4 | User A booking **Basketball besok 10.00** | "Hanya boleh satu fasilitas per slot" |
| 5 | Booking jam yang sudah lewat hari ini | Slot tampil **Tidak Tersedia** dan ditolak "Waktu yang dipilih sudah lewat" |
| 6 | Cancel booking sebelum jam main | "Booking berhasil dibatalkan", slot kembali **Tersedia** |
| 7 | Booking yang jam mainnya sudah mulai | Tombol Cancel nonaktif ("Pembatalan ditolak: waktu bermain sudah dimulai") |
| 8 | User A membuka panel ketersediaan, User B booking di jendela lain | Panel User A berubah sendiri dalam ≤ 15 detik |
| 9 | User biasa membuka `/admin` | Diarahkan ke Home dengan pesan "Akses ditolak, halaman tersebut hanya untuk admin" |
| 10 | Admin: tutup/buka slot, nonaktifkan fasilitas, batalkan booking user, ubah role | Semua berhasil dan langsung terlihat di halaman booking user |
| 11 | Admin: laporan harian & bulanan → **Cetak / PDF** | Total sesuai rumus PRD bagian 7, hasil cetak berlatar putih tanpa navbar |
| 12 | `npm run lint` dan `npm run build` | Lulus tanpa error |
| 13 | Buka web di HP / mode responsif lebar 390px | Kartu dan form jadi 1 kolom, menu jadi tombol **MENU** |

---

## Masalah yang Sering Terjadi

| Gejala / pesan | Penyebab dan solusi |
| --- | --- |
| Kotak "Database belum terhubung" | `.env.local` belum diisi atau salah. Perbaiki, lalu hentikan (`Ctrl + C`) dan jalankan lagi `npm run dev`. Di Vercel: isi Environment Variables lalu **Redeploy**. |
| "Database belum disiapkan..." | Skema belum dijalankan. Jalankan isi `docs/supabase-schema.sql` di SQL Editor (Langkah 2). |
| "Email belum dikonfirmasi..." | *Confirm email* masih menyala (Langkah 4). Untuk akun yang terlanjur dibuat, jalankan di SQL Editor: `update auth.users set email_confirmed_at = now() where email = 'email@contoh.com';` |
| "Username atau password salah" | Email/password salah atau akun belum terdaftar. |
| "Terlalu banyak percobaan..." / batas email | Supabase membatasi jumlah percobaan. Tunggu beberapa menit. |
| Menu **ADMIN** tidak muncul | Role akun belum admin (Langkah 6), lalu refresh halaman. |
| Web tiba-tiba tidak bisa login setelah lama tidak dipakai | Project Supabase gratis otomatis *paused* setelah ±1 minggu tidak dipakai. Buka dashboard Supabase dan klik **Restore project**. |
| Port 3000 sedang dipakai | Next.js otomatis memakai port lain (misal 3001), lihat alamatnya di terminal. |
