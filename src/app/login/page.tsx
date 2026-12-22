import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthSwitchLink } from "@/components/auth-switch-link";
import { HeroBackground } from "@/components/hero-background";
import { getSession } from "@/lib/auth";
import { safeNextPath, withNotice } from "@/lib/notices";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Login" };

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Halaman Login (desain: assets/design/02-login.png) - Proses 1: User Login
export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNextPath(params.next) ?? "";

  // Sudah login: tidak perlu login lagi.
  // Pesan "link konfirmasi tidak valid" tetap diteruskan supaya tidak hilang.
  const session = await getSession();
  if (session.userId) {
    const destination = next || "/book";
    redirect(params.notice === "confirm_failed" ? withNotice(destination, "confirm_failed") : destination);
  }

  return (
    <main className="relative isolate min-h-dvh overflow-hidden">
      <HeroBackground src="/images/hero-login.jpg" />
      <section className="flex flex-col items-center px-5 pb-16 pt-28 lg:pt-[140px]">
        <h1 className="text-center text-[clamp(32px,4.6vw,60px)] uppercase leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
          <span className="block font-light">LOGIN WITH YOUR</span>
          <span className="block font-extrabold italic">BINUSIAN ACCOUNT</span>
        </h1>

        <LoginForm next={next} />

        <p className="mt-6 text-center text-sm text-white/85">
          Belum punya akun?{" "}
          <AuthSwitchLink to="/register" next={next} className="font-bold underline-offset-4 hover:underline">
            Daftar di sini
          </AuthSwitchLink>
        </p>
      </section>
    </main>
  );
}
