import type { Metadata } from "next";
import { DbNotConnected } from "@/components/db-not-connected";
import { PageTitle } from "@/components/page-title";
import { requireUser } from "@/lib/auth";
import { DISPLAY_STATUSES } from "@/lib/constants";
import { friendlyDbError } from "@/lib/errors";
import { parseBookingId } from "@/lib/format";
import { BOOKING_COLUMNS } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { BookingDetail, DisplayStatus } from "@/lib/types";
import { HistoryFilters } from "./history-filters";
import { HistoryList } from "./history-list";

export const metadata: Metadata = { title: "Booking History" };

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Halaman Booking History (desain: 05-booking-history.png)
// IPO 9: LIHAT RIWAYAT BOOKING
export default async function HistoryPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 30) : "";
  const status = DISPLAY_STATUSES.find((s) => s === params.status) ?? "";
  const createdId = typeof params.created === "string" ? Number(params.created) : NaN;

  const session = await requireUser("/history");

  const header = (
    <>
      <PageTitle first="BOOKING" second="HISTORY" />
    </>
  );

  if (!session.configured) {
    return (
      <main className="mx-auto w-full max-w-[1240px] px-5 pb-20 pt-28 lg:pt-[150px]">
        {header}
        <div className="mt-10">
          <DbNotConnected />
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const userId = session.userId as string;

  // Hanya booking milik user sendiri, urut dari tanggal terbaru
  let bookings: BookingDetail[] = [];
  let loadError = "";
  const searchedId = q ? parseBookingId(q) : null;

  if (!q || searchedId !== null) {
    let query = supabase
      .from("booking_details")
      .select(BOOKING_COLUMNS)
      .eq("user_id", userId)
      .order("booking_date", { ascending: false })
      .order("start_hour", { ascending: false })
      .order("id", { ascending: false });
    if (searchedId !== null) query = query.eq("id", searchedId);
    if (status) query = query.eq("display_status", status as DisplayStatus);

    const { data, error } = await query;
    if (error) loadError = friendlyDbError(error);
    else bookings = (data ?? []) as BookingDetail[];
  }

  // Booking yang baru saja dibuat (redirect dari form booking: ?created=ID)
  let created: BookingDetail | null = null;
  if (Number.isSafeInteger(createdId) && createdId > 0) {
    const { data } = await supabase
      .from("booking_details")
      .select(BOOKING_COLUMNS)
      .eq("id", createdId)
      .eq("user_id", userId)
      .maybeSingle();
    created = (data as BookingDetail | null) ?? null;
  }

  return (
    <main className="mx-auto w-full max-w-[1240px] px-5 pb-20 pt-28 lg:pt-[150px]">
      {header}
      <HistoryFilters initialQuery={q} status={status} />
      {loadError ? (
        <p role="alert" className="alert alert-error mt-8 text-center">
          {loadError}
        </p>
      ) : (
        <HistoryList
          bookings={bookings}
          created={created}
          hasFilter={Boolean(q || status)}
        />
      )}
    </main>
  );
}
