// Pesan singkat yang dikirim lewat URL (?notice=kode) setelah redirect,
// lalu ditampilkan sebagai notifikasi oleh komponen <NoticeToast />.
// Hanya kode di daftar ini yang ditampilkan, jadi teks di URL tidak bisa diakali.

export type NoticeType = "success" | "error" | "info";

export const NOTICES = {
  login: { type: "success", message: "Login berhasil" },
  logout: { type: "info", message: "Logout berhasil. Sampai jumpa lagi!" },
  register: { type: "success", message: "Pendaftaran berhasil. Selamat datang!" },
  email_confirmed: { type: "success", message: "Email berhasil dikonfirmasi. Silakan login." },
  confirm_failed: { type: "error", message: "Link konfirmasi tidak valid atau sudah kedaluwarsa" },
  admin_only: { type: "error", message: "Akses ditolak, halaman tersebut hanya untuk admin" },
  report_admin_only: { type: "error", message: "Akses ditolak, hanya admin yang dapat membuat laporan" },
  booking_login: { type: "error", message: "Hanya user terdaftar yang dapat melakukan reservasi" },
  login_required: { type: "error", message: "Silakan login terlebih dahulu" },
  booking_aborted: { type: "info", message: "Booking tidak jadi dibuat" },
} as const satisfies Record<string, { type: NoticeType; message: string }>;

export type NoticeCode = keyof typeof NOTICES;

export function isNoticeCode(value: string | null | undefined): value is NoticeCode {
  return !!value && Object.prototype.hasOwnProperty.call(NOTICES, value);
}

/** Tambahkan ?notice=kode ke sebuah path, contoh: withNotice("/book", "login") */
export function withNotice(path: string, code: NoticeCode): string {
  const url = new URL(path, "http://localhost");
  url.searchParams.set("notice", code);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Validasi parameter ?next= supaya hanya boleh berisi path di dalam web ini.
 * Mencegah "open redirect": link jahat seperti /login?next=//situs-palsu.com
 * yang memakai web ini untuk melempar user ke situs lain.
 */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim();

  // Harus diawali satu "/" (diawali "//" berarti situs lain).
  // Tab, enter, karakter kontrol lain, dan "\" ditolak: browser membuang tab/enter
  // dan menganggap "\" sebagai "/", sehingga "/<tab>/situs-palsu.com" bisa berubah
  // menjadi "//situs-palsu.com".
  if (!path.startsWith("/") || path.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(path)) {
    return null;
  }

  // Cek sekali lagi dengan cara yang sama seperti browser membaca URL:
  // hasilnya harus tetap di web ini.
  const base = "http://web-ini.local";
  let url: URL;
  try {
    url = new URL(path, base);
  } catch {
    return null;
  }
  if (url.origin !== base) return null;
  if (["/login", "/register", "/auth"].some((prefix) => url.pathname.startsWith(prefix))) {
    return null;
  }
  // Kembalikan bentuk yang sudah dirapikan browser, bukan teks mentah dari URL
  return `${url.pathname}${url.search}${url.hash}`;
}
