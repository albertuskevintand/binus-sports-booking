import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { DB_NOT_CONNECTED, friendlyDbError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isValidDateString, todayWIB } from "@/lib/time";
import type { Slot } from "@/lib/types";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

// =====================================================================
// Proses 3: Facility Availability Checking
// GET /api/availability?facility=futsal&date=2027-01-11
// Mengembalikan 13 slot (06.00 - 18.00) beserta statusnya:
// Tersedia / Terisi / Tidak Tersedia
// =====================================================================
export async function GET(request: NextRequest) {
  const facility = request.nextUrl.searchParams.get("facility")?.trim() ?? "";
  const date = request.nextUrl.searchParams.get("date")?.trim() ?? "";

  // WHILE fasilitas atau tanggal kosong, OR tanggal sebelum hari ini
  if (!facility || !date) {
    return json({ error: "Fasilitas dan tanggal harus diisi" }, 400);
  }
  if (!isValidDateString(date) || date < todayWIB()) {
    return json({ error: "Tanggal tidak valid" }, 400);
  }
  if (!isSupabaseConfigured()) {
    return json({ error: DB_NOT_CONNECTED }, 503);
  }

  // GET semua booking aktif lalu FOR EACH slot 06:00 - 18:00 tentukan statusnya
  // (dihitung oleh fungsi SQL get_availability di database)
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_availability", {
    p_facility_slug: facility,
    p_date: date,
  });

  if (error) {
    const status = error.code === "P0001" ? 400 : 500;
    return json({ error: friendlyDbError(error) }, status);
  }

  const slots: Slot[] = ((data ?? []) as { start_hour: number; status: Slot["status"] }[]).map(
    (row) => ({ start_hour: Number(row.start_hour), status: row.status }),
  );

  // DISPLAY daftar ketersediaan fasilitas (13 slot waktu beserta statusnya)
  return json({ facility, date, slots, updatedAt: new Date().toISOString() });
}
