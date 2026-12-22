"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { NOTICES, isNoticeCode } from "@/lib/notices";
import { showToast } from "./toaster";

/**
 * Membaca ?notice=kode di URL (dikirim setelah redirect, misal setelah login)
 * lalu menampilkan pesannya sebagai notifikasi.
 */
export function NoticeToast() {
  const searchParams = useSearchParams();
  const notice = searchParams.get("notice");
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!notice) {
      handled.current = null;
      return;
    }
    if (handled.current === notice) return;
    handled.current = notice;

    if (isNoticeCode(notice)) {
      const { message, type } = NOTICES[notice];
      showToast(message, type);
    }

    // Hapus ?notice= dari URL supaya pesan tidak muncul lagi saat halaman di-refresh
    const url = new URL(window.location.href);
    url.searchParams.delete("notice");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [notice]);

  return null;
}
