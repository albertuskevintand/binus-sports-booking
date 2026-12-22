import type { Metadata } from "next";
import { DbNotConnected } from "@/components/db-not-connected";
import { PageTitle } from "@/components/page-title";
import { getSession } from "@/lib/auth";
import { FALLBACK_FACILITIES } from "@/lib/constants";
import { friendlyDbError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { Facility } from "@/lib/types";
import { FacilityCard } from "./facility-card";

export const metadata: Metadata = { title: "Book Facility" };

// Halaman Pilih Fasilitas (desain: 03-pilih-fasilitas.png & 03b-pilih-fasilitas-hover.png)
// IPO 3: LIHAT DAFTAR FASILITAS
export default async function BookPage() {
  const session = await getSession();

  // Saat database belum terhubung, tampilkan data cadangan agar tampilan tetap bisa dilihat
  let facilities: Facility[] = FALLBACK_FACILITIES;
  let loadError = "";

  if (session.configured) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("facilities")
      .select("id, slug, name, description, image_url, is_active, sort_order")
      .order("sort_order")
      .order("id");
    if (error) loadError = friendlyDbError(error);
    else facilities = (data ?? []) as Facility[];
  }

  return (
    <main className="mx-auto w-full max-w-[1320px] px-5 pb-20 pt-32 lg:pt-[196px]">
      <PageTitle first="HELLO" second="BINUSIAN!" variant="thin" size="lg" />
      <p className="mt-3 text-center text-[clamp(12px,1.45vw,20px)] font-bold tracking-[0.3em]">
        WHAT WOULD YOU LIKE TO BOOK?
      </p>

      {!session.configured && (
        <div className="mt-8">
          <DbNotConnected compact />
        </div>
      )}
      {loadError && (
        <p role="alert" className="alert alert-error mx-auto mt-8 max-w-xl text-center">
          {loadError}
        </p>
      )}

      <div className="facility-grid mt-12 grid justify-center justify-items-center gap-8 sm:grid-cols-[repeat(2,278px)] lg:mt-[100px] xl:grid-cols-[repeat(4,278px)] xl:gap-[47px]">
        {facilities.map((facility) => (
          <FacilityCard key={facility.id} facility={facility} />
        ))}
      </div>

      {facilities.length === 0 && !loadError && (
        <p className="mt-10 text-center text-white/70">Belum ada fasilitas.</p>
      )}
    </main>
  );
}
