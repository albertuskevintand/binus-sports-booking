import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DbNotConnected } from "@/components/db-not-connected";
import { PageTitle } from "@/components/page-title";
import { getSession } from "@/lib/auth";
import { LAST_SLOT_HOUR } from "@/lib/constants";
import { friendlyDbError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { addDays, nowWIB } from "@/lib/time";
import type { Facility, Slot } from "@/lib/types";
import { BookingForm } from "./booking-form";

export const metadata: Metadata = { title: "Form Booking" };

type Props = {
  params: Promise<{ slug: string }>;
};

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass mx-auto mt-10 max-w-xl rounded-[28px] p-8 text-center">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-3 text-sm text-white/75">{children}</div>
      <Link href="/book" className="btn-pill mt-6 h-[45px] px-8 text-sm font-medium">
        Pilih fasilitas lain
      </Link>
    </div>
  );
}

// Halaman Form Booking (desain: 04-form-booking.png)
// Proses 2 (Sports Facility Booking) + Proses 3 (Facility Availability Checking)
export default async function BookingPage({ params }: Props) {
  const { slug } = await params;
  const session = await getSession();

  if (!session.configured) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-5 pb-20 pt-28 lg:pt-[150px]">
        <PageTitle first="BOOK" second="FACILITY" />
        <div className="mt-10">
          <DbNotConnected />
        </div>
      </main>
    );
  }

  // Proses 2: IF user belum login THEN "Hanya user terdaftar yang dapat melakukan reservasi"
  if (!session.userId) {
    redirect(`/login?next=${encodeURIComponent(`/book/${slug}`)}&notice=booking_login`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("facilities")
    .select("id, slug, name, description, image_url, is_active, sort_order")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-5 pb-20 pt-28 lg:pt-[150px]">
        <PageTitle first="BOOK" second="FACILITY" />
        <Message title="Gagal memuat data">{friendlyDbError(error)}</Message>
      </main>
    );
  }
  if (!data) notFound();
  const facility = data as Facility;

  const title = <PageTitle first="BOOK" second={facility.name} />;

  if (!session.profile) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-5 pb-20 pt-28 lg:pt-[150px]">
        {title}
        <Message title="Akses ditolak">Hanya user terdaftar yang dapat melakukan reservasi</Message>
      </main>
    );
  }

  if (!facility.is_active) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-5 pb-20 pt-28 lg:pt-[150px]">
        {title}
        <Message title="Sedang Tidak Tersedia">
          Fasilitas {facility.name} sedang tidak tersedia untuk dibooking.
        </Message>
      </main>
    );
  }

  // Tanggal awal: hari ini (WIB). Jika slot terakhir (18.00) sudah lewat, pakai besok.
  const now = nowWIB();
  const today = now.date;
  const defaultDate = now.hour >= LAST_SLOT_HOUR ? addDays(today, 1) : today;

  // Ketersediaan awal untuk tanggal default (selanjutnya dimuat ulang tiap 15 detik dari browser)
  const { data: slotRows } = await supabase.rpc("get_availability", {
    p_facility_slug: facility.slug,
    p_date: defaultDate,
  });
  const initialSlots: Slot[] = ((slotRows ?? []) as Slot[]).map((row) => ({
    start_hour: Number(row.start_hour),
    status: row.status,
  }));
  const loadedAt = new Date().toISOString();

  return (
    <main className="mx-auto w-full max-w-[1100px] px-5 pb-20 pt-28 lg:pt-[150px]">
      {title}
      <p className="mt-2 text-center text-sm">
        <Link href="/book" className="text-white/70 underline-offset-4 hover:text-white hover:underline">
          Ganti fasilitas
        </Link>
      </p>

      <BookingForm
        facility={{ slug: facility.slug, name: facility.name }}
        profile={{ fullName: session.profile.full_name, binusianId: session.profile.binusian_id }}
        today={today}
        defaultDate={defaultDate}
        initialSlots={initialSlots}
        initialUpdatedAt={loadedAt}
      />
    </main>
  );
}
