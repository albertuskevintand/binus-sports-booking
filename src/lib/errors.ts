// Mengubah error dari Supabase menjadi pesan berbahasa Indonesia untuk user.

export const DB_NOT_CONNECTED =
  "Database belum terhubung. Isi file .env.local terlebih dahulu (lihat README.md).";

export const GENERIC_ERROR = "Terjadi kesalahan pada server. Silakan coba lagi.";

type SupabaseLikeError = {
  code?: string;
  message?: string;
} | null | undefined;

export function friendlyDbError(error: SupabaseLikeError): string {
  if (!error) return GENERIC_ERROR;
  const code = error.code ?? "";
  const message = error.message ?? "";

  // P0001 = "raise exception" dari fungsi SQL. Pesannya sudah sesuai pseudocode
  // (mis. "Slot sudah dibooking"), jadi langsung ditampilkan.
  if (code === "P0001") return message;

  // Unique index bentrok (dua orang klik bersamaan)
  if (code === "23505") return "Data yang sama sudah ada";

  // Tabel/fungsi belum dibuat: skema belum dijalankan di Supabase
  if (["PGRST202", "PGRST205", "42P01", "42883"].includes(code)) {
    return "Database belum disiapkan. Jalankan isi docs/supabase-schema.sql di SQL Editor Supabase.";
  }

  if (code === "42501") return "Akses ditolak";

  if (code === "PGRST301" || code === "PGRST303" || /jwt/i.test(message)) {
    return "Sesi login sudah berakhir, silakan login ulang";
  }

  if (/fetch failed|ENOTFOUND|ECONNREFUSED|network/i.test(message)) {
    return "Tidak dapat terhubung ke database. Periksa koneksi internet dan isi .env.local.";
  }

  return GENERIC_ERROR;
}
