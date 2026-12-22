// Konfigurasi Supabase dibaca dari environment variable (.env.local atau Vercel).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

/** true jika URL dan key Supabase sudah diisi. Jika belum, halaman menampilkan "Database belum terhubung". */
export function isSupabaseConfigured(): boolean {
  return /^https?:\/\/\S+$/.test(SUPABASE_URL) && SUPABASE_KEY.length > 20;
}

/**
 * Daftar domain email yang boleh mendaftar (opsional), dari ALLOWED_EMAIL_DOMAINS.
 * Contoh isi: "binus.ac.id,binus.edu". Kosong = semua domain boleh.
 */
export function getAllowedEmailDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS ?? "")
    .split(",")
    .map((domain) => domain.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}
