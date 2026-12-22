import { requireAdmin } from "@/lib/auth";
import { friendlyDbError } from "@/lib/errors";
import { formatDateLong } from "@/lib/format";
import { BOOKING_COLUMNS } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { isValidDateString, nowWIB } from "@/lib/time";
import type { BookingDetail, Facility, SlotBlock } from "@/lib/types";
import { DateNav } from "./date-nav";
import { ScheduleBoard } from "./schedule-board";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Tab "Jadwal & Booking" (IPO 10: LIHAT JADWAL HARIAN FASILITAS, IPO 12 & 13)
export default async function AdminSchedulePage({ searchParams }: Props) {
  await requireAdmin("/admin");
  const params = await searchParams;
  const now = nowWIB();
  const date = isValidDateString(params.date) ? params.date : now.date;

  const supabase = await createClient();
  const [facilitiesResult, bookingsResult, blocksResult] = await Promise.all([
    supabase
      .from("facilities")
      .select("id, slug, name, description, image_url, is_active, sort_order")
      .order("sort_order")
      .order("id"),
    supabase
      .from("booking_details")
      .select(BOOKING_COLUMNS)
      .eq("booking_date", date)
      .order("start_hour")
      .order("id"),
    supabase
      .from("slot_blocks")
      .select("id, facility_id, block_date, start_hour, reason")
      .eq("block_date", date),
  ]);

  const error = facilitiesResult.error ?? bookingsResult.error ?? blocksResult.error;

  return (
    <section className="mt-8">
      <DateNav date={date} today={now.date} />
      <h2 className="mt-5 text-center text-lg font-bold">Jadwal {formatDateLong(date)}</h2>

      {error ? (
        <p role="alert" className="alert alert-error mt-6 text-center">
          {friendlyDbError(error)}
        </p>
      ) : (
        <ScheduleBoard
          date={date}
          now={{ date: now.date, hour: now.hour }}
          facilities={(facilitiesResult.data ?? []) as Facility[]}
          bookings={(bookingsResult.data ?? []) as BookingDetail[]}
          blocks={(blocksResult.data ?? []) as SlotBlock[]}
        />
      )}
    </section>
  );
}
