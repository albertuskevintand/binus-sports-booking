import { SLOTS_PER_DAY } from "@/lib/constants";
import { daysInMonth } from "@/lib/time";
import type { BookingDetail, Facility } from "@/lib/types";

type ReportBooking = Pick<BookingDetail, "facility_id" | "status" | "booking_date" | "start_hour">;
type ReportFacility = Pick<Facility, "id" | "name">;

export type FacilityTotal = {
  facilityId: number;
  name: string;
  total: number;
};

export type ReportSummary = {
  totalTerisi: number;
  totalDibatalkan: number;
  perFacility: FacilityTotal[];
  /** true jika total terisi dan total dibatalkan sama-sama 0 */
  isEmpty: boolean;
};

// =====================================================================
// Proses 5: Daily Reservation Report Generation
// Rumus sesuai pseudocode:
//   booking "Dibatalkan" -> +1 total dibatalkan
//   selain itu           -> +1 total terisi dan +1 total fasilitasnya
// =====================================================================
export function summarize(
  bookings: Pick<BookingDetail, "facility_id" | "status">[],
  facilities: ReportFacility[],
): ReportSummary {
  // SET total terisi, total dibatalkan, dan total tiap fasilitas menjadi 0
  let totalTerisi = 0;
  let totalDibatalkan = 0;
  const perFacility = new Map<number, number>();
  for (const facility of facilities) perFacility.set(facility.id, 0);

  // FOR EACH booking
  for (const booking of bookings) {
    if (booking.status === "Dibatalkan") {
      totalDibatalkan += 1; // ADD 1 ke total dibatalkan
    } else {
      totalTerisi += 1; // ADD 1 ke total terisi
      perFacility.set(booking.facility_id, (perFacility.get(booking.facility_id) ?? 0) + 1);
    }
  }

  return {
    totalTerisi,
    totalDibatalkan,
    perFacility: facilities.map((facility) => ({
      facilityId: facility.id,
      name: facility.name,
      total: perFacility.get(facility.id) ?? 0,
    })),
    isEmpty: totalTerisi === 0 && totalDibatalkan === 0,
  };
}

/** Laporan harian: hanya booking yang tanggalnya sama dengan tanggal laporan */
export function buildDailyReport<T extends ReportBooking>(
  bookings: T[],
  facilities: ReportFacility[],
  reportDate: string,
) {
  const facilityOrder = new Map(facilities.map((facility, index) => [facility.id, index]));
  // IF tanggal booking sama dengan tanggal laporan THEN tulis ke laporan
  const rows = bookings
    .filter((booking) => booking.booking_date === reportDate)
    .sort(
      (a, b) =>
        a.start_hour - b.start_hour ||
        (facilityOrder.get(a.facility_id) ?? 0) - (facilityOrder.get(b.facility_id) ?? 0),
    );
  return { rows, summary: summarize(rows, facilities) };
}

export type FacilityOccupancy = {
  facilityId: number;
  name: string;
  /** jam terpakai = booking yang tidak dibatalkan */
  used: number;
  cancelled: number;
  /** jumlah hari x 13 slot */
  capacity: number;
  percent: number;
};

/** Laporan bulanan (IPO 15): total, okupansi per fasilitas, dan rekap per tanggal */
export function buildMonthlyReport<T extends ReportBooking>(
  bookings: T[],
  facilities: ReportFacility[],
  month: string,
) {
  const rows = bookings.filter((booking) => booking.booking_date.startsWith(`${month}-`));
  const summary = summarize(rows, facilities);
  const days = daysInMonth(month);
  const capacityPerFacility = days * SLOTS_PER_DAY;

  // PEMAKAIAN (%) = SLOT TERPAKAI / (JUMLAH HARI x 13) x 100
  const occupancy: FacilityOccupancy[] = facilities.map((facility) => {
    const own = rows.filter((booking) => booking.facility_id === facility.id);
    const used = own.filter((booking) => booking.status !== "Dibatalkan").length;
    const cancelled = own.length - used;
    return {
      facilityId: facility.id,
      name: facility.name,
      used,
      cancelled,
      capacity: capacityPerFacility,
      percent: capacityPerFacility > 0 ? (used / capacityPerFacility) * 100 : 0,
    };
  });

  const totalCapacity = capacityPerFacility * facilities.length;
  const overallPercent = totalCapacity > 0 ? (summary.totalTerisi / totalCapacity) * 100 : 0;

  // Rekap per tanggal (hanya tanggal yang ada booking)
  const byDateMap = new Map<string, T[]>();
  for (const booking of rows) {
    const list = byDateMap.get(booking.booking_date) ?? [];
    list.push(booking);
    byDateMap.set(booking.booking_date, list);
  }
  const byDate = [...byDateMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => ({ date, ...summarize(list, facilities) }));

  return { rows, summary, days, capacityPerFacility, occupancy, overallPercent, byDate };
}

/** 12.5 -> "12,5%" */
export function formatPercent(value: number): string {
  return `${value.toFixed(1).replace(".", ",")}%`;
}
