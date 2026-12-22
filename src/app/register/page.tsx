import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthSwitchLink } from "@/components/auth-switch-link";
import { HeroBackground } from "@/components/hero-background";
import { getSession } from "@/lib/auth";
import { getAllowedEmailDomains } from "@/lib/env";
import { safeNextPath } from "@/lib/notices";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftar Akun" };

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Halaman Daftar Akun (tidak ada di Figma, mengikuti gaya halaman Login)
export default async function RegisterPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNextPath(params.next) ?? "";

  const session = await getSession();
  if (session.userId) redirect(next || "/book");

  const allowedDomains = getAllowedEmailDomains();

  return (
    <main className="relative isolate min-h-dvh overflow-hidden">
      <HeroBackground src="/images/hero-login.jpg" />
      <section className="flex flex-col items-center px-5 pb-16 pt-28 lg:pt-[140px]">
        <h1 className="text-center text-[clamp(30px,4.2vw,54px)] uppercase leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
          <span className="block font-light">CREATE YOUR</span>
          <span className="block font-extrabold italic">BINUSIAN ACCOUNT</span>
        </h1>

        <RegisterForm next={next} allowedDomains={allowedDomains} />

        <p className="mt-6 text-center text-sm text-white/85">
          Sudah punya akun?{" "}
          <AuthSwitchLink to="/login" next={next} className="font-bold underline-offset-4 hover:underline">
            Login di sini
          </AuthSwitchLink>
        </p>
      </section>
    </main>
  );
}
