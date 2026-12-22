import Link from "next/link";
import { PageTitle } from "@/components/page-title";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <PageTitle first="PAGE NOT" second="FOUND" size="lg" variant="thin" />
      <p className="mt-5 text-white/75">Halaman yang Anda cari tidak ditemukan.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link href="/" className="btn-pill h-[45px] px-8 text-sm font-medium">
          Home
        </Link>
        <Link href="/book" className="btn-pill h-[45px] px-8 text-sm font-medium">
          Book Facility
        </Link>
      </div>
    </main>
  );
}
