// Fungsi bantu untuk menampilkan data (format tanggal, jam, dan Booking ID)

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** 1 -> "BK-0001" */
export function bookingCode(id: number): string {
  return `BK-${String(id).padStart(4, "0")}`;
}

/** 1 -> "BK - 0001" (gaya kartu Booking History di Figma) */
export function bookingCodeSpaced(id: number): string {
  return `BK - ${String(id).padStart(4, "0")}`;
}

/**
 * Ambil angka Booking ID dari teks pencarian.
 * "BK-0001", "bk 0001", "0001", dan "1" semuanya menjadi 1.
 */
export function parseBookingId(query: string): number | null {
  const match = query.trim().match(/^(?:bk\s*-?\s*)?0*(\d{1,9})$/i);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** 18 -> "18.00 - 19.00" */
export function slotLabel(startHour: number): string {
  return `${pad2(startHour)}.00 - ${pad2(startHour + 1)}.00`;
}

/** "2027-01-11" -> "11 - 01 - 2027" */
export function formatDateDashed(dateString: string): string {
  const [year, month, day] = dateString.split("-");
  return `${day} - ${month} - ${year}`;
}

/** "2027-01-11" -> "11/01/2027" */
export function formatDateSlash(dateString: string): string {
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
}

/** "2026-12-22" -> "Selasa, 22 Desember 2026" */
export function formatDateLong(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${DAY_NAMES[weekday]}, ${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

/** "2026-12" -> "Desember 2026" */
export function formatMonthLong(monthString: string): string {
  const [year, month] = monthString.split("-").map(Number);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** Tampilkan "-" untuk nilai kosong */
export function orDash(value: string | null | undefined): string {
  return value && value.trim() ? value : "-";
}
