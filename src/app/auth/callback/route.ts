import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { withNotice } from "@/lib/notices";
import { createClient } from "@/lib/supabase/server";

/**
 * Tujuan link konfirmasi email dari Supabase (hanya dipakai jika fitur
 * "Confirm email" di Supabase aktif). Menukar kode dari link menjadi sesi login.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const goTo = (path: string) => NextResponse.redirect(new URL(path, origin));

  // Link kedaluwarsa / tidak valid
  if (searchParams.get("error") || searchParams.get("error_description")) {
    return goTo(withNotice("/login", "confirm_failed"));
  }
  if (!isSupabaseConfigured()) return goTo("/login");

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return goTo(withNotice("/book", "login"));
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return goTo(withNotice("/book", "login"));
  }

  // Misalnya link dibuka di browser lain: email sudah terkonfirmasi, tinggal login manual
  return goTo(withNotice("/login", "email_confirmed"));
}
