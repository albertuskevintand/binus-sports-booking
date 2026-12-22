import { cache } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { NoticeCode } from "@/lib/notices";
import type { Profile } from "@/lib/types";

export type Session = {
  /** false jika .env.local belum diisi */
  configured: boolean;
  userId: string | null;
  email: string | null;
  /** data user terdaftar (tabel profiles). null = belum login / tidak terdaftar */
  profile: Profile | null;
};

const EMPTY_SESSION: Omit<Session, "configured"> = {
  userId: null,
  email: null,
  profile: null,
};

/**
 * Membaca sesi user yang sedang login beserta profilnya (role, nama, BINUSIAN ID).
 * Dibungkus cache() supaya dalam satu request hanya dijalankan sekali,
 * walaupun dipanggil dari Navbar dan halaman sekaligus.
 */
export const getSession = cache(async (): Promise<Session> => {
  // Status login berbeda untuk tiap pengunjung, jadi halaman harus dirender per request
  // (tidak boleh disimpan sebagai halaman statis saat build).
  await connection();

  if (!isSupabaseConfigured()) return { configured: false, ...EMPTY_SESSION };

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!claims?.sub) return { configured: true, ...EMPTY_SESSION };

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, binusian_id, user_type, role, created_at")
      .eq("id", claims.sub)
      .maybeSingle();

    return {
      configured: true,
      userId: claims.sub,
      email: typeof claims.email === "string" ? claims.email : null,
      profile: (profile as Profile | null) ?? null,
    };
  } catch (error) {
    // Error internal Next.js (misal sinyal render dinamis) harus diteruskan
    unstable_rethrow(error);
    // Supabase tidak bisa dihubungi: anggap belum login
    return { configured: true, ...EMPTY_SESSION };
  }
});

/** Halaman yang wajib login. Jika belum login, arahkan ke /login?next=... */
export async function requireUser(nextPath: string, notice: NoticeCode = "login_required") {
  const session = await getSession();
  if (session.configured && !session.userId) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}&notice=${notice}`);
  }
  return session;
}

/**
 * Halaman khusus admin. Selain admin diarahkan keluar dengan pesan
 * "Akses ditolak, halaman tersebut hanya untuk admin".
 */
export async function requireAdmin(
  nextPath: string,
  notice: NoticeCode = "admin_only",
) {
  const session = await getSession();
  if (!session.configured) return session;
  if (!session.userId) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}&notice=${notice}`);
  }
  if (session.profile?.role !== "admin") {
    redirect(`/?notice=${notice}`);
  }
  return session;
}
