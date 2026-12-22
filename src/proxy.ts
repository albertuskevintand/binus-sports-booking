import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Next.js 16: file ini menggantikan middleware.ts.
// Berjalan sebelum setiap halaman dirender untuk memperbarui sesi login Supabase.
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Link konfirmasi email Supabase kadang kembali ke halaman utama ("/?code=...").
  // Teruskan ke /auth/callback supaya kodenya diproses.
  if (
    pathname === "/" &&
    (searchParams.has("code") ||
      searchParams.has("token_hash") ||
      searchParams.has("error_description"))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    // Jalankan di semua path kecuali file statis dan gambar
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|images/|facilities/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
