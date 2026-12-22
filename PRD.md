# PRD: BINUS @Malang Sports Hall Booking System

> Dokumen ini adalah spesifikasi untuk dibangun oleh Claude Code.
> Baca seluruh PRD ini, lihat gambar di `assets/design/`, lalu bangun aplikasinya
> tahap demi tahap sesuai bagian **13. Urutan Pengerjaan**.

| | |
| --- | --- |
| Proyek | Tugas AOL Program Design Method, BINUS University |
| Tim | Albertus Kevin Tandiono (3002738682), Kevin Caesario Budiman (3002819143), Rifqi Setya Perdana (3002785382) |
| Sumber | Desain Figma teman (file "Untitled"), IPO chart (`docs/IPO_chart.drawio`), pseudocode (`docs/pseudocode.txt`) |
| Stack | Next.js (App Router, TypeScript, Tailwind CSS) + Supabase (PostgreSQL + Auth), deploy ke Vercel |
| Versi | 1.0, 22 Desember 2026 |

---

## 1. Latar Belakang & Tujuan

Booking fasilitas olahraga di BINUS @Malang Multifunction Sports Hall masih manual, sehingga
sering terjadi bentrok jadwal. Aplikasi web ini membuat booking online yang:

1. Menampilkan ketersediaan lapangan per jam secara real-time.
2. Mencegah dua orang membooking lapangan yang sama di jam yang sama.
3. Membatasi booking hanya untuk civitas BINUS yang terdaftar.
4. Memberi admin alat untuk mengelola fasilitas, jadwal, booking, dan membuat laporan.

Aplikasi harus **mengikuti alur pseudocode** dan **tampilan desain Figma**, karena akan
dinilai dosen dengan membandingkan web dengan IPO chart dan pseudocode.

## 2. Pengguna

| Peran | Siapa | Bisa apa |
| --- | --- | --- |
| Pengunjung | Belum login | Lihat Home, daftar akun, login |
| User | Mahasiswa, Dosen, Staf yang terdaftar | Booking, cek ketersediaan, lihat riwayat, batalkan booking |
| Admin | Pengelola sports hall | Semua fitur user + kelola fasilitas, jadwal, booking semua user, user, laporan |

## 3. Aturan Bisnis (WAJIB)

| Kode | Aturan |
| --- | --- |
| BR-01 | Jam operasional **06.00 - 19.00 WIB**. |
| BR-02 | Booking per **slot 1 jam**, jam mulai **06.00 sampai 18.00** (13 slot per hari per fasilitas). Jam mulai harus tepat di awal jam. |
| BR-03 | Satu fasilitas **tidak bisa** dibooking dua user pada tanggal + slot yang sama. |
| BR-04 | Hanya **user terdaftar** (mahasiswa/dosen/staf) yang bisa booking. |
| BR-05 | Satu user hanya boleh booking **satu fasilitas per slot** (tidak boleh booking Futsal dan Basket di jam yang sama). |
| BR-06 | Tidak bisa booking tanggal/jam yang sudah lewat. |
| BR-07 | Pembatalan hanya boleh **sebelum jam main dimulai**. Booking yang dibatalkan membuat slot kembali Tersedia. |
| BR-08 | Ketersediaan slot **diperbarui otomatis** (tanpa refresh manual). |
| BR-09 | Admin mengelola fasilitas, jadwal (tutup slot untuk maintenance/event), dan booking. |
| BR-10 | Admin bisa membuat **laporan harian dan bulanan**. |
| BR-11 | **Tidak ada** batas jumlah booking per user (tidak ada aturan "maksimal 3 booking"). |
| BR-12 | Semua perhitungan waktu memakai zona **Asia/Jakarta (WIB)**, termasuk saat server di Vercel (UTC). |

Aturan BR-02, BR-03, BR-05, BR-06, BR-07 **harus dicek di database** (fungsi SQL), bukan hanya
di tampilan, supaya tidak bisa diakali dan aman dari dua orang yang klik bersamaan.

## 4. Fasilitas

| slug | Nama | Gambar |
| --- | --- | --- |
| basketball | Basketball | `assets/facilities/basketball.png` |
| volleyball | Volleyball | `assets/facilities/volleyball.png` |
| futsal | Futsal | `assets/facilities/futsal.png` |
| badminton | Badminton Court | `assets/facilities/badminton.png` |

> Di desain Figma kartu ke-4 bernama **"OTHERS"** (gambar stik game). Karena fasilitas resmi
> adalah Badminton Court, kartu ke-4 diganti **BADMINTON** dengan gambar kok (shuttlecock)
> yang juga ada di file Figma.

## 5. Status

**Status slot** (proses Availability Checking):
- `Tersedia` : bisa dibooking
- `Terisi` : sudah ada booking aktif
- `Tidak Tersedia` : jam sudah lewat, ditutup admin, atau fasilitas nonaktif

**Status booking**:
- Disimpan di database: `Aktif` atau `Dibatalkan`
- Ditampilkan ke user: `Aktif`, `Selesai` (booking aktif yang jam mainnya sudah lewat), `Dibatalkan`
- Warna: Aktif hijau `#7ED48F`, Selesai biru `#7FB2E5`, Dibatalkan abu `#C8C8C8`
  (desain Figma memakai label Confirmed/Completed/Cancelled, kita pakai istilah pseudocode)

**Booking ID** tampil dengan format `BK-0001` (dari id angka, diberi nol di depan sampai 4 digit).

## 6. Halaman & Kebutuhan Fungsional

Semua halaman memakai **Navbar** yang sama (lihat bagian 8). Label tampilan pakai bahasa
Inggris seperti Figma, **pesan error/sukses pakai bahasa Indonesia persis seperti pseudocode**.

### 6.1 Home `/` (desain: `assets/design/01-home.png`)
- Foto latar penuh `assets/images/hero-home.jpg` + lapisan gradasi biru gelap.
- Judul tengah: "WELCOME TO **_BINUS @MALANG_**" (WELCOME TO tipis, BINUS @MALANG extra bold italic),
  baris kedua "**MULTIFUNCTION SPORTS HALL**" bold.
- Tambahan: tombol pill "Book Now" ke `/book`.
- Kiri bawah: kutipan italic *"Talent wins games, but teamwork and intelligence win championships."*
  lalu "**Michael Jordan**" bold.
- Kanan bawah: link "CONTACT US" ke `https://binus.ac.id/malang/`.

### 6.2 Login `/login` (desain: `assets/design/02-login.png`) — Proses 1
- Foto latar `assets/images/hero-login.jpg` + gradasi.
- Judul: "LOGIN WITH YOUR" (tipis) / "**_BINUSIAN ACCOUNT_**" (extra bold italic).
- Kartu kaca (715 x 433, sudut membulat, border putih tipis, latar hitam transparan + blur)
  berisi label "Email", input, label "Password", input, tombol "Login".
- Validasi sesuai pseudocode:
  - kosong → "Username dan password harus diisi" (boleh "Email dan password harus diisi")
  - salah → "Username atau password salah"
  - berhasil → "Login berhasil", buat sesi, arahkan ke `/book` (atau halaman asal `?next=`)
- Role ditentukan dari profil: `admin` atau `user`.
- Link "Belum punya akun? Daftar di sini" ke `/register`.
- Catatan: Figma memakai **email** untuk login. Supabase Auth juga memakai email.

### 6.3 Daftar Akun `/register` (tidak ada di Figma, ikuti gaya halaman Login)
- Field: Full Name, BINUSIAN ID / NIM, Status (Mahasiswa / Dosen / Staf), Email, Password, Ulangi Password.
- Validasi: semua wajib, password minimal 8 karakter, konfirmasi harus sama, BINUSIAN ID unik,
  email unik. Opsional: env `ALLOWED_EMAIL_DOMAINS=binus.ac.id` untuk membatasi domain email.
- Setelah daftar, profil dibuat otomatis (trigger database) dengan role `user`.
- Jika terjadi error, isian form **tidak boleh hilang**.

### 6.4 Pilih Fasilitas `/book` (desain: `03-pilih-fasilitas.png`, `03b-pilih-fasilitas-hover.png`)
- Judul "HELLO" (sangat tipis) "**_BINUSIAN!_**" (extra bold italic), ukuran besar (~70px).
- Subjudul "WHAT WOULD YOU LIKE TO BOOK?" bold dengan letter-spacing lebar.
- 4 kartu (278 x 415, radius ~40px, border putih): nama fasilitas di atas (italic, huruf kapital,
  letter-spacing), gambar bola di bagian bawah, sebagian terpotong keluar kartu seperti desain.
- **Hover**: kartu sedikit membesar dan nama fasilitas menjadi extra bold (lihat `03b`).
- Klik kartu → `/book/[slug]`. Fasilitas nonaktif tampil redup + label "Sedang Tidak Tersedia" dan tidak bisa diklik.

### 6.5 Form Booking `/book/[slug]` (desain: `04-form-booking.png`) — Proses 2 & 3
- Wajib login. Jika belum: arahkan ke `/login?next=/book/[slug]`
  (pesan pseudocode: "Hanya user terdaftar yang dapat melakukan reservasi").
- Judul "BOOK **_FUTSAL_**" (nama fasilitas) + link kecil "Ganti fasilitas".
- Kartu form (484 lebar) berisi, berurutan seperti Figma:
  1. **Date** – input tanggal, minimal hari ini (WIB)
  2. **Choose Time Slot** – dropdown 13 slot "06.00 - 07.00" … "18.00 - 19.00";
     slot yang bukan Tersedia di-disable dan diberi keterangan statusnya.
     Teks kecil di bawah: "Bookings are in 1-hour slots, e.g. 06.00 = 06.00–07.00"
  3. **Full Name** – otomatis dari profil, read-only
  4. **ID** – BINUSIAN ID dari profil, read-only
  5. **Activity Type** – dropdown: Latihan Rutin, Friendly Match, Turnamen / Kompetisi, Kegiatan UKM, Perkuliahan / Kelas, Rekreasi, Lainnya
  6. **Purpose** – teks, opsional
  7. **Additional Request** – teks, opsional
  8. **Special Notes** – teks, opsional
  9. Tombol teks bold "**CREATE BOOKING**"
- **Tambahan (Proses 3, di samping form pada desktop):** panel "Ketersediaan {Fasilitas}"
  berisi grid 13 slot dengan status berwarna (Tersedia hijau, Terisi merah, Tidak Tersedia abu).
  Klik slot Tersedia = memilih slot di dropdown. **Muat ulang otomatis tiap 15 detik** dan
  tampilkan jam terakhir diperbarui.
- Validasi (urutan seperti pseudocode, dicek di fungsi database `create_booking`):
  - data kosong → "Semua data booking harus diisi"
  - jam di luar 06-18 → "Slot waktu tidak valid"
  - sudah lewat → "Waktu yang dipilih sudah lewat"
  - slot ditutup admin → "Slot tidak tersedia (ditutup oleh admin)"
  - fasilitas sudah dibooking → "Slot sudah dibooking"
  - user sudah punya booking di slot itu → "Hanya boleh satu fasilitas per slot"
- Jika gagal: tampilkan pesan + "Ingin mencoba slot lain?", isian form **tetap**, dan ketersediaan dimuat ulang.
- Jika berhasil: arahkan ke `/history?created={id}` dan langsung buka modal Booking Details
  dengan banner "Booking berhasil dibuat!" (konfirmasi: booking ID, nama & ID user, fasilitas, tanggal, slot, status).

### 6.6 Booking History `/history` (desain: `05-booking-history.png`)
- Wajib login. Hanya booking milik user sendiri.
- Judul "BOOKING **_HISTORY_**".
- Baris atas: kotak "Search Booking ID" dengan ikon kaca pembesar (cari otomatis saat berhenti
  mengetik; "BK-0001", "0001", atau "1" sama-sama cocok) + dropdown "All Status" (Aktif / Selesai / Dibatalkan).
  Filter disimpan di URL (`?q=&status=`).
- Daftar kartu (lebar penuh, radius ~12px, border putih):
  - baris 1 bold: `BK - 0001`
  - baris 2: `Futsal | 11 - 01 - 2027 | 18.00 - 19.00`
  - baris 3 tipis: jenis aktivitas
  - kanan atas: status berwarna
  - tombol pill "View Details" dan "Cancel" (Cancel di-disable jika tidak bisa dibatalkan, dengan tooltip alasannya)
- Urutan: tanggal terbaru dulu. Jika kosong: pesan + tombol "Book Facility".

### 6.7 Modal Booking Details (desain: `06-booking-details.png`)
- Latar halaman di-blur gelap. Judul "BOOKING **_DETAILS_**" di atas kartu.
- Isi (label bold, nilai tipis): Booking ID, Facility, Date, Time Slot, Full Name, ID,
  Activity Type, Purpose, Additional Request, Special Notes, Status (berwarna). Nilai kosong tampil "-".
- Tombol pill "Back" di kanan bawah. Tutup juga dengan Esc atau klik di luar kartu.

### 6.8 Modal Konfirmasi Cancel (desain: `07-konfirmasi-cancel.png`) — Proses 4
- Latar di-blur. Teks besar bold "ARE YOU SURE YOU WANT TO CANCEL YOUR BOOKING?",
  ringkasan booking kecil di bawahnya, tombol pill "Yes" dan "No" (102 x 45).
- Validasi di fungsi database `cancel_booking`:
  - bukan milik user / tidak ada → "Booking tidak ditemukan"
  - bukan Aktif → "Hanya booking aktif yang dapat dibatalkan"
  - jam main sudah mulai → "Pembatalan ditolak: waktu bermain sudah dimulai"
  - berhasil → status "Dibatalkan", slot kembali Tersedia, tampilkan "Booking berhasil dibatalkan"

### 6.9 Panel Admin `/admin/*` (tidak ada di Figma, pakai gaya yang sama)
Hanya role admin; selain admin diarahkan ke Home dengan pesan
"Akses ditolak, halaman tersebut hanya untuk admin". Judul "ADMIN **_PANEL_**" + tab:

1. **Jadwal & Booking** `/admin` – pilih tanggal (tombol ‹ › dan date picker). Tabel baris = 13 slot,
   kolom = fasilitas. Sel: booking aktif (kode, nama, tombol "Batalkan" dengan konfirmasi Ya/Tidak),
   slot ditutup (alasan + "Buka lagi"), slot lewat ("Lewat"), atau Tersedia (+ "Tutup slot" dengan alasan).
   Di bawahnya tabel semua booking di tanggal itu (klik baris = modal detail).
2. **Fasilitas** `/admin/facilities` – ubah nama/deskripsi, tombol Aktifkan/Nonaktifkan.
3. **Laporan** `/admin/reports` – Proses 5, lihat bagian 7.
4. **User** `/admin/users` – daftar user (nama, BINUSIAN ID, status, role), tombol "Jadikan Admin"/"Jadikan User"
   (admin tidak bisa mengubah dirinya sendiri).

## 7. Laporan (Proses 5)

**Harian** (`?type=daily&date=YYYY-MM-DD`), mengikuti pseudocode:
- Judul "LAPORAN RESERVASI HARIAN" + tanggal (format Indonesia, misal "Selasa, 22 Desember 2026").
- Kartu total: tiap fasilitas, Total Terisi, Total Dibatalkan.
  Rumus: booking `Dibatalkan` → +1 total dibatalkan; selain itu → +1 total terisi dan +1 total fasilitasnya.
- Tabel: Booking ID, Fasilitas, Slot Waktu, Nama User (ID), Aktivitas, Status.
- Jika tidak ada data: "Tidak ada reservasi pada tanggal ini".

**Bulanan** (`?type=monthly&month=YYYY-MM`):
- Judul "LAPORAN RESERVASI BULANAN" + bulan.
- Kartu total yang sama, tabel okupansi per fasilitas (jam terpakai / (jumlah hari × 13) × 100%),
  dan rekap per tanggal (hanya tanggal yang ada booking).

Tombol "Cetak / PDF" memanggil `window.print()`; saat dicetak latar jadi putih dan navbar/tombol disembunyikan.

## 8. Desain Visual (dari Figma)

- **Font:** Montserrat (Google Fonts) berat 200-800 + italic. Gaya judul khas: kata pertama
  tipis/bold, kata kedua **extra bold italic** (contoh "BOOKING _HISTORY_").
- **Latar:** hitam `#000` dengan 3 cahaya biru buram (radial gradient):
  kiri tengah biru `rgba(16,116,168,.55)`, kanan atas biru muda `rgba(150,196,218,.55)`,
  kanan bawah biru `rgba(14,92,160,.6)`. Posisinya tetap (fixed) saat scroll.
- **Teks:** putih. Teks sekunder putih 60-80%.
- **Kartu kaca:** border putih 70-80% 1px, latar hitam 45%, backdrop blur, radius besar (28-40px).
- **Input:** transparan, border putih 1px, radius 8px, teks putih, tinggi ~30px (form booking) atau 62px (login).
- **Tombol:** pill transparan dengan border putih; hover = latar putih, teks hitam.
- **Navbar:** logo `assets/images/logo-binus-white.png` (103 x 61) di kiri; menu kanan
  HOME · BOOK FACILITY · BOOKING HISTORY · LOGIN (15px, spasi ~40px). Menu halaman aktif **bold**.
  Navbar menimpa konten (absolute) di atas foto. Jika login: LOGIN berganti LOGOUT, dan admin melihat menu ADMIN.
  Di layar kecil (<1024px) menu jadi tombol "MENU" yang membuka daftar.
- **Responsif:** harus nyaman di HP (lebar 390px): kartu fasilitas jadi 1 kolom, form 1 kolom.

## 9. Teknologi & Arsitektur

- **Next.js** versi terbaru (App Router, TypeScript, Tailwind CSS, folder `src/`).
  Matikan `cacheComponents` di `next.config.ts` supaya halaman yang membaca cookie login dirender per request.
  Gunakan Server Actions untuk login/daftar/booking/pembatalan/aksi admin, dan
  Route Handler `GET /api/availability?facility=&date=` untuk ketersediaan.
- **Supabase**: Auth email + password, PostgreSQL, Row Level Security.
  Paket: `@supabase/supabase-js` dan `@supabase/ssr` (client server memakai cookie, plus file `proxy.ts`
  untuk memperbarui sesi; di Next.js 16 `middleware.ts` sudah berganti nama menjadi `proxy.ts`).
- **Env:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, opsional `ALLOWED_EMAIL_DOMAINS`.
  Sediakan `.env.example`. Jika env belum diisi, halaman menampilkan pesan "Database belum terhubung", bukan error.
- **Gambar:** salin `assets/images/*` ke `public/images/` dan `assets/facilities/*` ke `public/facilities/`,
  tampilkan dengan `next/image`.

## 10. Database (Supabase)

Skema lengkap yang **sudah diuji** ada di `docs/supabase-schema.sql` (boleh dipakai langsung).
Ringkasan:

| Tabel | Kolom penting |
| --- | --- |
| `profiles` | id (= auth.users.id), full_name, binusian_id (unik), user_type (Mahasiswa/Dosen/Staf), role (user/admin) |
| `facilities` | id, slug, name, description, image_url, is_active, sort_order |
| `slot_blocks` | facility_id, block_date, start_hour (6-18), reason — slot yang ditutup admin |
| `bookings` | id, user_id, facility_id, booking_date, start_hour (6-18), activity_type, purpose, additional_request, special_notes, status (Aktif/Dibatalkan), created_at, cancelled_at, cancelled_by |

- Unique index parsial: `(facility_id, booking_date, start_hour) where status='Aktif'` (BR-03)
  dan `(user_id, booking_date, start_hour) where status='Aktif'` (BR-05).
- View `booking_details` (security_invoker) = booking + nama user + nama fasilitas +
  `booking_code`, `display_status` (Aktif/Selesai/Dibatalkan), `can_cancel`.
- Fungsi: `get_availability(slug, date)`, `create_booking(...)`, `cancel_booking(id)`, `is_admin()`,
  `binusian_id_taken(id)`, `now_wib()`, trigger `handle_new_user` (buat profil saat daftar).
- RLS: user hanya melihat booking & profil sendiri; admin melihat semua; insert/update booking hanya lewat fungsi.
- Jadikan admin: `update public.profiles set role='admin' where id = (select id from auth.users where email='...');`

## 11. Pemetaan ke IPO Chart & Pseudocode

| Pseudocode | Implementasi |
| --- | --- |
| 1. User Login | halaman `/login` + server action `login` |
| 2. Sports Facility Booking | `/book/[slug]` + server action `createBooking` → SQL `create_booking` |
| 3. Facility Availability Checking | `/api/availability` → SQL `get_availability` + panel ketersediaan |
| 4. Booking Cancellation | `/history` modal cancel → server action → SQL `cancel_booking` |
| 5. Daily Reservation Report | `/admin/reports` + fungsi `summarize()` di `src/lib/reports.ts` |

Beri komentar singkat berbahasa Indonesia di kode pada setiap proses di atas (contoh `// Proses 2: Sports Facility Booking`)
supaya mudah dijelaskan saat presentasi.

## 12. Kriteria Selesai (Acceptance Criteria)

- [ ] Semua halaman di bagian 6 ada dan tampilannya mirip gambar `assets/design/`.
- [ ] User baru bisa daftar, login, logout.
- [ ] Booking Futsal jam 10.00 besok berhasil dan muncul di History sebagai `BK-0001` status Aktif.
- [ ] User lain mencoba Futsal 10.00 besok → slot tampil "Terisi" dan jika dipaksa muncul "Slot sudah dibooking".
- [ ] User yang sama mencoba Basketball 10.00 besok → "Hanya boleh satu fasilitas per slot".
- [ ] Booking tanggal/jam lewat → ditolak.
- [ ] Pembatalan sebelum jam main berhasil; slot kembali Tersedia; booking yang sudah mulai tidak bisa dibatalkan.
- [ ] Panel ketersediaan berubah sendiri dalam ≤15 detik saat user lain booking.
- [ ] Non-admin membuka `/admin` → diarahkan keluar.
- [ ] Admin bisa tutup/buka slot, nonaktifkan fasilitas, batalkan booking user, ubah role user.
- [ ] Laporan harian & bulanan menghitung total sesuai rumus bagian 7 dan bisa dicetak.
- [ ] `npm run lint` dan `npm run build` lulus tanpa error.
- [ ] Tampilan rapi di layar HP 390px.

## 13. Urutan Pengerjaan (untuk Claude Code)

1. Buat project Next.js (TypeScript, Tailwind, App Router, `src/`), pasang Montserrat, salin asset ke `public/`.
2. Buat layout global: latar glow, Navbar, gaya kartu/input/tombol.
3. Halaman Home dan Login/Register (tampilan dulu).
4. Siapkan Supabase: jalankan `docs/supabase-schema.sql`, buat helper client server + `proxy.ts`, sambungkan login/daftar/logout.
5. Halaman pilih fasilitas → form booking + panel ketersediaan + `/api/availability`.
6. Booking History + modal detail + modal cancel.
7. Panel admin (jadwal, fasilitas, user) → laporan harian & bulanan.
8. Uji semua kriteria bagian 12, perbaiki, lalu tulis README berisi langkah setup Supabase & Vercel dalam bahasa Indonesia.

## 14. Di Luar Lingkup

Pembayaran, notifikasi email/WhatsApp, booking berulang mingguan, login SSO BINUS, aplikasi mobile native.
