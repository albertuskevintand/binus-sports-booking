import type { Metadata } from "next";
import { StatusText } from "@/components/status-text";
import { requireAdmin } from "@/lib/auth";
import { friendlyDbError } from "@/lib/errors";
import {
  bookingCode,
  formatDateDashed,
  formatDateLong,
  formatMonthLong,
  slotLabel,
} from "@/lib/format";
import { fetchBookingsInRange } from "@/lib/queries";
import {
  buildDailyReport,
  buildMonthlyReport,
  formatPercent,
  type ReportSummary,
} from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";
import { formatClockWIB, isValidDateString, isValidMonthString, monthRange, nowWIB } from "@/lib/time";
import type { Facility } from "@/lib/types";
import { ReportControls } from "./report-controls";

export const metadata: Metadata = { title: "Laporan" };

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Kartu total: tiap fasilitas, Total Terisi, Total Dibatalkan */
function SummaryCards({ summary }: { summary: ReportSummary }) {
  const cards = [
    ...summary.perFacility.map((item) => ({ label: item.name, value: item.total, strong: false })),
    { label: "Total Terisi", value: summary.totalTerisi, strong: true },
    { label: "Total Dibatalkan", value: summary.totalDibatalkan, strong: true },
  ];
  return (
    <div className="print-break-avoid mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-[16px] border px-4 py-3 ${card.strong ? "border-white/80 bg-white/10" : "border-white/35 bg-white/[0.04]"}`}
        >
          <p className="text-[12px] text-white/75">{card.label}</p>
          <p className="mt-1 text-2xl font-extrabold">{card.value}</p>
        </div>
      ))}
    </div>
  );
}

function ReportHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const now = nowWIB();
  return (
    <header className="text-center">
      <p className="text-[12px] tracking-[0.2em] text-white/60">BINUS @MALANG MULTIFUNCTION SPORTS HALL</p>
      <h2 className="mt-2 text-[clamp(20px,2.6vw,28px)] font-extrabold tracking-wide">{title}</h2>
      <p className="mt-1 text-base font-medium">{subtitle}</p>
      <p className="mt-1 text-[12px] text-white/55">
        Dibuat: {formatDateDashed(now.date)} {formatClockWIB(new Date()).slice(0, 5)} WIB
      </p>
    </header>
  );
}

// =====================================================================
// Tab "Laporan" - Proses 5: Daily Reservation Report Generation
// (+ laporan bulanan sesuai IPO 15)
// =====================================================================
export default async function AdminReportsPage({ searchParams }: Props) {
  // IF user tidak login sebagai Admin THEN "Akses ditolak, hanya admin yang dapat membuat laporan"
  await requireAdmin("/admin/reports", "report_admin_only");

  const params = await searchParams;
  const now = nowWIB();
  const type = params.type === "monthly" ? "monthly" : "daily";
  const date = typeof params.date === "string" ? params.date : now.date;
  const month = typeof params.month === "string" ? params.month : now.date.slice(0, 7);

  const currentYear = Number(now.date.slice(0, 4));
  const years = Array.from({ length: currentYear - 2024 + 2 }, (_, index) => 2024 + index);
  const monthYear = Number(month.slice(0, 4));
  if (isValidMonthString(month) && !years.includes(monthYear)) years.push(monthYear);
  years.sort((a, b) => a - b);

  const controls = (
    <ReportControls key={`${type}-${date}-${month}`} type={type} date={date} month={month} years={years} />
  );

  // WHILE tanggal laporan kosong atau tidak valid -> "Masukkan tanggal laporan yang valid"
  const invalid = type === "daily" ? !isValidDateString(date) : !isValidMonthString(month);
  if (invalid) {
    return (
      <section className="mt-8">
        {controls}
        <p role="alert" className="alert alert-error mx-auto mt-8 max-w-md text-center">
          {type === "daily" ? "Masukkan tanggal laporan yang valid" : "Masukkan bulan laporan yang valid"}
        </p>
      </section>
    );
  }

  const supabase = await createClient();
  const range = type === "daily" ? { start: date, end: date } : monthRange(month);
  const [{ data: facilityRows, error: facilityError }, { bookings, error: bookingError }] =
    await Promise.all([
      supabase.from("facilities").select("id, name, sort_order").order("sort_order").order("id"),
      fetchBookingsInRange(supabase, range.start, range.end),
    ]);

  const loadError = facilityError ? friendlyDbError(facilityError) : bookingError;
  if (loadError) {
    return (
      <section className="mt-8">
        {controls}
        <p role="alert" className="alert alert-error mt-8 text-center">{loadError}</p>
      </section>
    );
  }

  const facilities = (facilityRows ?? []) as Pick<Facility, "id" | "name" | "sort_order">[];

  if (type === "daily") {
    const { rows, summary } = buildDailyReport(bookings, facilities, date);
    return (
      <section className="mt-8">
        {controls}
        <article className="glass mt-6 rounded-[28px] p-5 sm:p-8">
          <ReportHeader title="LAPORAN RESERVASI HARIAN" subtitle={formatDateLong(date)} />
          <SummaryCards summary={summary} />

          {summary.isEmpty ? (
            <p className="mt-8 rounded-[16px] border border-white/30 px-5 py-8 text-center">
              Tidak ada reservasi pada tanggal ini
            </p>
          ) : (
            <div className="mt-8 overflow-x-auto">
              <table className="data-table min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col">Booking ID</th>
                    <th scope="col">Fasilitas</th>
                    <th scope="col">Slot Waktu</th>
                    <th scope="col">Nama User (ID)</th>
                    <th scope="col">Aktivitas</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((booking) => (
                    <tr key={booking.id}>
                      <td className="font-semibold">{bookingCode(booking.id)}</td>
                      <td>{booking.facility_name}</td>
                      <td className="whitespace-nowrap">{slotLabel(booking.start_hour)}</td>
                      <td>
                        {booking.full_name} ({booking.binusian_id})
                      </td>
                      <td>{booking.activity_type}</td>
                      <td>
                        <StatusText status={booking.display_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>
    );
  }

  const report = buildMonthlyReport(bookings, facilities, month);
  return (
    <section className="mt-8">
      {controls}
      <article className="glass mt-6 rounded-[28px] p-5 sm:p-8">
        <ReportHeader title="LAPORAN RESERVASI BULANAN" subtitle={formatMonthLong(month)} />
        <SummaryCards summary={report.summary} />

        <h3 className="mt-8 font-bold">Okupansi per Fasilitas</h3>
        <p className="mt-1 text-[12px] text-white/60">
          Okupansi = jam terpakai / ({report.days} hari × 13 slot) × 100%
        </p>
        <div className="print-break-avoid mt-3 overflow-x-auto">
          <table className="data-table min-w-[640px]">
            <thead>
              <tr>
                <th scope="col">Fasilitas</th>
                <th scope="col">Jam Terpakai</th>
                <th scope="col">Kapasitas (jam)</th>
                <th scope="col">Dibatalkan</th>
                <th scope="col">Okupansi</th>
              </tr>
            </thead>
            <tbody>
              {report.occupancy.map((item) => (
                <tr key={item.facilityId}>
                  <td>{item.name}</td>
                  <td>{item.used}</td>
                  <td>{item.capacity}</td>
                  <td>{item.cancelled}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="w-14 font-semibold">{formatPercent(item.percent)}</span>
                      <span aria-hidden className="no-print h-2 w-28 overflow-hidden rounded-full bg-white/15">
                        <span
                          className="block h-full rounded-full bg-selesai"
                          style={{ width: `${Math.min(100, item.percent)}%` }}
                        />
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="font-bold">
                <td>Total</td>
                <td>{report.summary.totalTerisi}</td>
                <td>{report.capacityPerFacility * report.occupancy.length}</td>
                <td>{report.summary.totalDibatalkan}</td>
                <td>{formatPercent(report.overallPercent)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 className="mt-8 font-bold">Rekap per Tanggal</h3>
        {report.byDate.length === 0 ? (
          <p className="mt-3 rounded-[16px] border border-white/30 px-5 py-8 text-center">
            Tidak ada reservasi pada bulan ini
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col">Tanggal</th>
                  {facilities.map((facility) => (
                    <th key={facility.id} scope="col">
                      {facility.name}
                    </th>
                  ))}
                  <th scope="col">Total Terisi</th>
                  <th scope="col">Total Dibatalkan</th>
                </tr>
              </thead>
              <tbody>
                {report.byDate.map((day) => (
                  <tr key={day.date}>
                    <td className="whitespace-nowrap">{formatDateLong(day.date)}</td>
                    {day.perFacility.map((item) => (
                      <td key={item.facilityId}>{item.total}</td>
                    ))}
                    <td className="font-semibold">{day.totalTerisi}</td>
                    <td>{day.totalDibatalkan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}
