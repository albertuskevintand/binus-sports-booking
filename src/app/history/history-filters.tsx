"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { DISPLAY_STATUSES } from "@/lib/constants";

type Props = {
  initialQuery: string;
  status: string;
};

/**
 * Kotak "Search Booking ID" + dropdown "All Status".
 * Filter disimpan di URL (?q=&status=), pencarian berjalan otomatis
 * setelah user berhenti mengetik.
 */
export function HistoryFilters({ initialQuery, status }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  // Nilai dropdown langsung berubah walaupun halaman masih memuat data baru
  const [shownStatus, setShownStatus] = useOptimistic(status);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function updateUrl(next: { q?: string; status?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("created");
    params.delete("notice");
    if (next.q !== undefined) {
      if (next.q.trim()) params.set("q", next.q.trim());
      else params.delete("q");
    }
    if (next.status !== undefined) {
      if (next.status) params.set("status", next.status);
      else params.delete("status");
    }
    const search = params.toString();
    startTransition(() => {
      if (next.status !== undefined) setShownStatus(next.status);
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    });
  }

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:mt-[34px]">
      <div className="relative flex-1">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <label htmlFor="search_booking" className="sr-only">
          Search Booking ID
        </label>
        <input
          id="search_booking"
          type="search"
          value={query}
          placeholder="Search Booking ID"
          autoComplete="off"
          onChange={(event) => {
            const value = event.target.value;
            setQuery(value);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => updateUrl({ q: value }), 400);
          }}
          className="field h-[45px] rounded-[9px] pl-11 text-[15px]"
        />
        {isPending && (
          <span
            aria-hidden
            className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-white/25 border-t-white"
          />
        )}
      </div>

      <label htmlFor="status_filter" className="sr-only">
        Filter status
      </label>
      <select
        id="status_filter"
        value={shownStatus}
        onChange={(event) => updateUrl({ status: event.target.value })}
        className="field h-[45px] rounded-[9px] text-[15px] sm:w-[216px]"
      >
        <option value="">All Status</option>
        {DISPLAY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
