import { useEffect, useState } from "react";

/**
 * Hook untuk komponen client di halaman Login/Register.
 *
 * Menyimpan halaman tujuan setelah login (?next=...) lalu menghapusnya dari
 * address bar, supaya URL tetap rapi: "/login", bukan "/login?next=%2Fhistory".
 * Nilainya disimpan di state, jadi tetap ikut terkirim lewat form walaupun
 * URL sudah bersih.
 *
 * Catatan: jika halaman di-refresh, tujuan ini hilang dan setelah login
 * user diarahkan ke /book.
 */
export function useNextPath(next: string): string {
  // Nilai pertama dari server disimpan; tidak ikut berubah walaupun URL sudah dibersihkan
  const [savedNext] = useState(next);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("next")) return;
    url.searchParams.delete("next");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  return savedNext;
}
