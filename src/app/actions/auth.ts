"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { USER_TYPES } from "@/lib/constants";
import { getAllowedEmailDomains, isSupabaseConfigured } from "@/lib/env";
import { DB_NOT_CONNECTED, friendlyDbError } from "@/lib/errors";
import { safeNextPath, withNotice } from "@/lib/notices";
import { createClient } from "@/lib/supabase/server";
import type { FormState, UserType } from "@/lib/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function fail(prev: FormState, message: string): FormState {
  return { status: "error", message, attempt: prev.attempt + 1 };
}

// =====================================================================
// Proses 1: User Login
// =====================================================================
export async function login(prev: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, "email").toLowerCase();
  const password = typeof formData.get("password") === "string" ? String(formData.get("password")) : "";
  const nextPath = safeNextPath(formData.get("next"));

  // IF username atau password kosong THEN DISPLAY "Username dan password harus diisi"
  if (!email || !password) {
    return fail(prev, "Username dan password harus diisi");
  }

  if (!isSupabaseConfigured()) return fail(prev, DB_NOT_CONNECTED);

  // CHECK akun di data user terdaftar (Supabase Auth)
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return fail(prev, "Email belum dikonfirmasi. Buka link konfirmasi yang dikirim ke email Anda.");
    }
    if (error?.status === 429) {
      return fail(prev, "Terlalu banyak percobaan login. Coba lagi beberapa saat lagi.");
    }
    if (error && error.status !== 400 && error.code !== "invalid_credentials") {
      return fail(prev, friendlyDbError({ message: error.message }));
    }
    // IF akun tidak ditemukan OR password tidak cocok
    return fail(prev, "Username atau password salah");
  }

  // Role ditentukan dari profil: admin atau user (mahasiswa, dosen, staf)
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    // Akun ada di Auth tetapi tidak ada di data user terdaftar
    await supabase.auth.signOut({ scope: "local" });
    return fail(prev, "Username atau password salah");
  }

  // Sesi user sudah dibuat (cookie). Status login = BERHASIL, tampilkan "Login berhasil".
  redirect(withNotice(nextPath ?? "/book", "login"));
}

// =====================================================================
// Daftar akun baru (role otomatis "user", profil dibuat oleh trigger database)
// =====================================================================
export async function register(prev: FormState, formData: FormData): Promise<FormState> {
  const fullName = text(formData, "full_name");
  const binusianId = text(formData, "binusian_id");
  const userType = text(formData, "user_type");
  const email = text(formData, "email").toLowerCase();
  const password = typeof formData.get("password") === "string" ? String(formData.get("password")) : "";
  const confirm = typeof formData.get("confirm_password") === "string" ? String(formData.get("confirm_password")) : "";
  const nextPath = safeNextPath(formData.get("next"));

  if (!fullName || !binusianId || !userType || !email || !password || !confirm) {
    return fail(prev, "Semua data harus diisi");
  }
  if (fullName.length > 100) return fail(prev, "Nama terlalu panjang (maksimal 100 karakter)");
  if (!/^[A-Za-z0-9.-]{3,30}$/.test(binusianId)) {
    return fail(prev, "BINUSIAN ID / NIM hanya boleh berisi huruf dan angka (3-30 karakter)");
  }
  if (!USER_TYPES.includes(userType as UserType)) return fail(prev, "Status harus Mahasiswa, Dosen, atau Staf");
  if (!EMAIL_PATTERN.test(email)) return fail(prev, "Format email tidak valid");

  const allowedDomains = getAllowedEmailDomains();
  const emailDomain = email.split("@")[1] ?? "";
  if (allowedDomains.length > 0 && !allowedDomains.includes(emailDomain)) {
    return fail(prev, `Gunakan email dengan domain ${allowedDomains.map((d) => "@" + d).join(" atau ")}`);
  }
  if (password.length < 8) return fail(prev, "Password minimal 8 karakter");
  if (password !== confirm) return fail(prev, "Ulangi password tidak sama dengan password");

  if (!isSupabaseConfigured()) return fail(prev, DB_NOT_CONNECTED);

  const supabase = await createClient();

  // BINUSIAN ID harus unik
  const { data: taken, error: takenError } = await supabase.rpc("binusian_id_taken", {
    p_binusian_id: binusianId,
  });
  if (takenError) return fail(prev, friendlyDbError(takenError));
  if (taken) return fail(prev, "BINUSIAN ID / NIM sudah terdaftar");

  // Alamat web ini, untuk link konfirmasi email (jika fitur "Confirm email" aktif)
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = headerList.get("origin") ?? `${protocol}://${host}`;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Data ini dibaca trigger handle_new_user untuk membuat baris profiles
      data: { full_name: fullName, binusian_id: binusianId, user_type: userType },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    switch (error.code) {
      case "user_already_exists":
      case "email_exists":
        return fail(prev, "Email sudah terdaftar");
      case "weak_password":
        return fail(prev, "Password terlalu lemah, gunakan kombinasi huruf dan angka");
      case "email_address_invalid":
        return fail(prev, "Format email tidak valid atau domain email tidak diterima");
      case "over_email_send_rate_limit":
        return fail(prev, "Batas pengiriman email konfirmasi tercapai. Coba lagi nanti (atau matikan \"Confirm email\" di Supabase, lihat README).");
      case "signup_disabled":
        return fail(prev, "Pendaftaran akun sedang dinonaktifkan");
      case "unexpected_failure":
        // Biasanya karena BINUSIAN ID bentrok saat trigger membuat profil
        return fail(prev, "Gagal menyimpan data user. Pastikan BINUSIAN ID / NIM belum terdaftar.");
      default:
        if (/already registered/i.test(error.message)) return fail(prev, "Email sudah terdaftar");
        return fail(prev, "Pendaftaran gagal, silakan coba lagi.");
    }
  }

  // Jika "Confirm email" aktif dan email sudah terdaftar, Supabase tidak memberi error
  // tetapi mengembalikan user tanpa identities.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return fail(prev, "Email sudah terdaftar");
  }

  if (data.session) {
    // "Confirm email" nonaktif: user langsung login
    redirect(withNotice(nextPath ?? "/book", "register"));
  }

  return {
    status: "success",
    message:
      "Pendaftaran berhasil! Link konfirmasi sudah dikirim ke email Anda. Buka link tersebut, lalu login.",
    attempt: prev.attempt + 1,
  };
}

// =====================================================================
// Logout: hapus sesi user, lalu arahkan ke halaman login
// =====================================================================
export async function logout(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect(withNotice("/login", "logout"));
}
