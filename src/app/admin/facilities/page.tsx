import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { friendlyDbError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { todayWIB } from "@/lib/time";
import type { Facility } from "@/lib/types";
import { FacilityManager } from "./facility-manager";

export const metadata: Metadata = { title: "Kelola Fasilitas" };

// Tab "Fasilitas" (IPO 11: KELOLA FASILITAS OLAHRAGA)
export default async function AdminFacilitiesPage() {
  await requireAdmin("/admin/facilities");
  const supabase = await createClient();

  const [facilitiesResult, upcomingResult] = await Promise.all([
    supabase
      .from("facilities")
      .select("id, slug, name, description, image_url, is_active, sort_order")
      .order("sort_order")
      .order("id"),
    // Booking aktif mendatang per fasilitas (info saat menonaktifkan fasilitas)
    supabase
      .from("bookings")
      .select("facility_id")
      .eq("status", "Aktif")
      .gte("booking_date", todayWIB()),
  ]);

  if (facilitiesResult.error) {
    return (
      <p role="alert" className="alert alert-error mt-8 text-center">
        {friendlyDbError(facilitiesResult.error)}
      </p>
    );
  }

  const upcomingCounts: Record<number, number> = {};
  for (const row of (upcomingResult.data ?? []) as { facility_id: number }[]) {
    upcomingCounts[row.facility_id] = (upcomingCounts[row.facility_id] ?? 0) + 1;
  }

  return (
    <section className="mt-8">
      <FacilityManager
        facilities={(facilitiesResult.data ?? []) as Facility[]}
        upcomingCounts={upcomingCounts}
      />
    </section>
  );
}
