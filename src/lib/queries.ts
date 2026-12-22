import { friendlyDbError } from "@/lib/errors";
import type { createClient } from "@/lib/supabase/server";
import type { BookingDetail } from "@/lib/types";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

/** Kolom yang diambil dari view booking_details */
export const BOOKING_COLUMNS =
  "id, booking_code, user_id, full_name, binusian_id, user_type, facility_id, facility_slug, facility_name, booking_date, start_hour, activity_type, purpose, additional_request, special_notes, status, display_status, can_cancel, created_at, cancelled_at";

/**
 * Ambil semua booking pada rentang tanggal (termasuk yang dibatalkan).
 * Supabase membatasi 1000 baris per permintaan, jadi diambil per halaman.
 */
export async function fetchBookingsInRange(
  supabase: SupabaseServerClient,
  startDate: string,
  endDate: string,
): Promise<{ bookings: BookingDetail[]; error: string }> {
  const pageSize = 1000;
  const bookings: BookingDetail[] = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("booking_details")
      .select(BOOKING_COLUMNS)
      .gte("booking_date", startDate)
      .lte("booking_date", endDate)
      .order("booking_date")
      .order("start_hour")
      .order("id")
      .range(from, from + pageSize - 1);

    if (error) return { bookings: [], error: friendlyDbError(error) };
    const rows = (data ?? []) as BookingDetail[];
    bookings.push(...rows);
    if (rows.length < pageSize) break;
  }

  return { bookings, error: "" };
}

/** Hanya izinkan gambar lokal (dari folder public) supaya next/image tidak error */
export function safeImageSrc(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith("/") && !url.startsWith("//") ? url : null;
}
