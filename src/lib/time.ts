// BR-12: semua perhitungan waktu memakai zona Asia/Jakarta (WIB),
// termasuk saat server berjalan di Vercel (zona UTC).
const TIME_ZONE = "Asia/Jakarta";

const wibFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** Tanggal (YYYY-MM-DD) dan jam sekarang dalam WIB */
export function nowWIB(date: Date = new Date()) {
  const parts = wibFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    second: Number(get("second")),
  };
}

/** Tanggal hari ini dalam WIB, format YYYY-MM-DD */
export function todayWIB(): string {
  return nowWIB().date;
}

/** Jam saat ini WIB dalam format "10.15.30" */
export function formatClockWIB(date: Date): string {
  const { hour, minute, second } = nowWIB(date);
  return [hour, minute, second].map((n) => String(n).padStart(2, "0")).join(".");
}

/** Cek string tanggal YYYY-MM-DD yang benar-benar ada di kalender */
export function isValidDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Cek string bulan YYYY-MM */
export function isValidMonthString(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** Tambah/kurangi hari pada tanggal YYYY-MM-DD */
export function addDays(dateString: string, days: number): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

/** Jumlah hari dalam bulan YYYY-MM */
export function daysInMonth(monthString: string): number {
  const [year, month] = monthString.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Tanggal pertama dan terakhir dari bulan YYYY-MM */
export function monthRange(monthString: string): { start: string; end: string } {
  const lastDay = String(daysInMonth(monthString)).padStart(2, "0");
  return { start: `${monthString}-01`, end: `${monthString}-${lastDay}` };
}

/**
 * Apakah jam mulai slot sudah lewat? (sama dengan aturan di database:
 * tanggal + jam mulai <= waktu sekarang WIB)
 */
export function isSlotPast(
  dateString: string,
  startHour: number,
  now: { date: string; hour: number } = nowWIB(),
): boolean {
  if (dateString < now.date) return true;
  if (dateString > now.date) return false;
  return startHour <= now.hour;
}
