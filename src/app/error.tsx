"use client"; // Error boundary wajib Client Component

import { useEffect } from "react";
import { PageTitle } from "@/components/page-title";

// Ditampilkan jika terjadi error tak terduga saat merender halaman
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <PageTitle first="TERJADI" second="KESALAHAN" />
      <p className="mt-4 max-w-md text-white/75">
        Maaf, halaman gagal dimuat. Periksa koneksi internet Anda, lalu coba lagi.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="btn-pill mt-8 h-[45px] px-8 text-sm font-medium"
      >
        Coba lagi
      </button>
    </main>
  );
}
