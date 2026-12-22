"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

type Props = {
  type: "daily" | "monthly";
  date: string;
  month: string;
  /** Pilihan tahun di dropdown bulan */
  years: number[];
};

/** IPO 16: LIHAT LAPORAN - pilih jenis laporan (harian / bulanan) dan tanggal / bulan */
export function ReportControls({ type, date, month, years }: Props) {
  const router = useRouter();
  const [reportType, setReportType] = useState(type);
  const [dateValue, setDateValue] = useState(date);
  const [monthValue, setMonthValue] = useState(month.slice(5, 7) || "01");
  const [yearValue, setYearValue] = useState(month.slice(0, 4) || String(years[years.length - 1]));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url =
      reportType === "daily"
        ? `/admin/reports?type=daily&date=${encodeURIComponent(dateValue)}`
        : `/admin/reports?type=monthly&month=${yearValue}-${monthValue}`;
    router.push(url);
  }

  const tabClass = (active: boolean) =>
    `rounded-full px-5 py-2 text-sm transition-colors ${
      active ? "bg-white font-bold text-black" : "font-medium hover:bg-white/10"
    }`;

  return (
    <form
      onSubmit={submit}
      className="no-print glass flex flex-col gap-4 rounded-[24px] p-5 lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-white/85">Jenis laporan</legend>
          <div className="inline-flex rounded-full border border-white/50 p-1">
            <button type="button" aria-pressed={reportType === "daily"} onClick={() => setReportType("daily")} className={tabClass(reportType === "daily")}>
              Harian
            </button>
            <button type="button" aria-pressed={reportType === "monthly"} onClick={() => setReportType("monthly")} className={tabClass(reportType === "monthly")}>
              Bulanan
            </button>
          </div>
        </fieldset>

        {reportType === "daily" ? (
          <div>
            <label htmlFor="report_date" className="mb-1.5 block text-[13px] font-medium text-white/85">
              Tanggal laporan
            </label>
            <input
              id="report_date"
              type="date"
              value={dateValue}
              onChange={(event) => setDateValue(event.target.value)}
              className="field h-10 w-[190px] text-sm"
            />
          </div>
        ) : (
          <div className="flex gap-2">
            <div>
              <label htmlFor="report_month" className="mb-1.5 block text-[13px] font-medium text-white/85">
                Bulan
              </label>
              <select
                id="report_month"
                value={monthValue}
                onChange={(event) => setMonthValue(event.target.value)}
                className="field h-10 w-[150px] text-sm"
              >
                {MONTHS.map((name, index) => {
                  const value = String(index + 1).padStart(2, "0");
                  return (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label htmlFor="report_year" className="mb-1.5 block text-[13px] font-medium text-white/85">
                Tahun
              </label>
              <select
                id="report_year"
                value={yearValue}
                onChange={(event) => setYearValue(event.target.value)}
                className="field h-10 w-[110px] text-sm"
              >
                {years.map((year) => (
                  <option key={year} value={String(year)}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <button type="submit" className="btn-pill h-10 px-6 text-sm font-medium">
          Tampilkan
        </button>
      </div>

      <button
        type="button"
        onClick={() => window.print()}
        className="btn-pill h-10 px-6 text-sm font-bold"
      >
        Cetak / PDF
      </button>
    </form>
  );
}
