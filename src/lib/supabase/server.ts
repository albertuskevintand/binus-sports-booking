import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/**
 * Membuat Supabase client untuk sisi server (Server Component, Server Action,
 * Route Handler). Sesi login disimpan di cookie, sehingga setiap query
 * dijalankan sebagai user yang sedang login dan dibatasi oleh Row Level Security.
 * Buat client baru di setiap request, jangan disimpan di variabel global.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Component tidak boleh menulis cookie. Aman diabaikan karena
          // proxy.ts sudah memperbarui sesi sebelum halaman dirender.
        }
      },
    },
  });
}
