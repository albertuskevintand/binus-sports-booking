"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, isValidDateString } from "@/lib/time";

/** Pilih tanggal jadwal: tombol ‹ › dan date picker */
export function DateNav({ date, today }: { date: string; today: string }) {
  const router = useRouter();

  return (
    <div className="no-print flex flex-wrap items-center justify-center gap-3">
      <Link
        href={`/admin?date=${addDays(date, -1)}`}
        aria-label="Hari sebelumnya"
        className="btn-pill h-10 w-10 text-xl leading-none"
      >
        ‹
      </Link>
      <input
        key={date}
        type="date"
        defaultValue={date}
        aria-label="Pilih tanggal jadwal"
        onChange={(event) => {
          if (isValidDateString(event.target.value)) {
            router.push(`/admin?date=${event.target.value}`);
          }
        }}
        className="field h-10 w-[180px] text-sm"
      />
      <Link
        href={`/admin?date=${addDays(date, 1)}`}
        aria-label="Hari berikutnya"
        className="btn-pill h-10 w-10 text-xl leading-none"
      >
        ›
      </Link>
      {date !== today && (
        <Link href="/admin" className="btn-pill h-10 px-5 text-sm font-medium">
          Hari ini
        </Link>
      )}
    </div>
  );
}
