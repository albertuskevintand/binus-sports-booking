import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/env";

/**
 * Dipanggil oleh src/proxy.ts di setiap request.
 * Tugasnya memperbarui token login (refresh) yang hampir kedaluwarsa
 * lalu menyimpan cookie terbaru ke browser.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Jika .env.local belum diisi, lewati saja (halaman akan menampilkan pesan).
  if (!isSupabaseConfigured()) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Header anti-cache supaya cookie sesi tidak ikut tersimpan di CDN
        Object.entries(headers ?? {}).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // Penting: jangan menaruh kode lain di antara createServerClient dan getClaims().
  // getClaims() memverifikasi token dan me-refresh-nya bila perlu.
  try {
    await supabase.auth.getClaims();
  } catch {
    // Supabase sedang tidak bisa dihubungi: lanjutkan saja, halaman akan menangani.
  }

  return response;
}
