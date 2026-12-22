"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  ACTIVITY_TYPES,
  FIRST_SLOT_HOUR,
  LAST_SLOT_HOUR,
  MAX_TEXT_LENGTH,
} from "@/lib/constants";
import { DB_NOT_CONNECTED, friendlyDbError } from "@/lib/errors";
import { formatDateDashed, slotLabel } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isValidDateString } from "@/lib/time";
import type { ActionResult, FormState, SlotStatus } from "@/lib/types";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function fail(prev: FormState, message: string): FormState {
  return { status: "error", message, attempt: prev.attempt + 1 };
}

// =====================================================================
// Proses 2: Sports Facility Booking
// =====================================================================
export async function createBooking(prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session.configured) return fail(prev, DB_NOT_CONNECTED);

  // IF user belum login sebagai user terdaftar
  if (!session.userId || !session.profile) {
    return fail(prev, "Hanya user terdaftar yang dapat melakukan reservasi");
  }

  // INPUT fasilitas, tanggal booking, dan jam mulai (+ data tambahan dari form)
  const facility = text(formData, "facility");
  const date = text(formData, "date");
  const startHourText = text(formData, "start_hour");
  const activityType = text(formData, "activity_type");
  const purpose = text(formData, "purpose");
  const additionalRequest = text(formData, "additional_request");
  const specialNotes = text(formData, "special_notes");

  // IF ada data booking yang kosong
  if (!facility || !date || !startHourText || !activityType) {
    return fail(prev, "Semua data booking harus diisi");
  }
  if (!isValidDateString(date)) return fail(prev, "Tanggal tidak valid");

  // ELSE IF jam mulai sebelum 06:00, setelah 18:00, atau tidak tepat di awal jam
  const startHour = Number(startHourText);
  if (!/^\d{1,2}$/.test(startHourText) || startHour < FIRST_SLOT_HOUR || startHour > LAST_SLOT_HOUR) {
    return fail(prev, "Slot waktu tidak valid");
  }
  if (!(ACTIVITY_TYPES as readonly string[]).includes(activityType)) {
    return fail(prev, "Jenis aktivitas tidak valid");
  }
  if ([purpose, additionalRequest, specialNotes].some((value) => value.length > MAX_TEXT_LENGTH)) {
    return fail(prev, `Purpose, Additional Request, dan Special Notes maksimal ${MAX_TEXT_LENGTH} karakter`);
  }

  // Pengecekan berikutnya dilakukan oleh fungsi SQL create_booking di database
  // (aman dari dua orang yang menekan tombol di detik yang sama):
  //   ELSE IF tanggal dan jam mulai sudah lewat        -> "Waktu yang dipilih sudah lewat"
  //   ELSE IF slot ditutup admin                        -> "Slot tidak tersedia (ditutup oleh admin)"
  //   ELSE IF fasilitas sudah punya booking aktif       -> "Slot sudah dibooking"
  //   ELSE IF user sudah punya booking di slot yang sama -> "Hanya boleh satu fasilitas per slot"
  //   ELSE SAVE booking dengan booking ID baru dan status "Aktif"
  const supabase = await createClient();
  const { data: bookingId, error } = await supabase.rpc("create_booking", {
    p_facility_slug: facility,
    p_date: date,
    p_start_hour: startHour,
    p_activity_type: activityType,
    p_purpose: purpose || null,
    p_additional_request: additionalRequest || null,
    p_special_notes: specialNotes || null,
  });

  if (error || bookingId === null || bookingId === undefined) {
    return fail(prev, friendlyDbError(error));
  }

  // Hasil booking = BERHASIL. Status slot otomatis berubah dari "Tersedia" menjadi "Terisi".
  // DISPLAY konfirmasi booking (modal Booking Details di halaman Booking History).
  redirect(`/history?created=${encodeURIComponent(String(bookingId))}`);
}

// =====================================================================
// Proses 4: Booking Cancellation (oleh user pemilik booking)
// =====================================================================
export async function cancelBooking(bookingId: number): Promise<ActionResult> {
  const session = await getSession();
  if (!session.configured) return { ok: false, message: DB_NOT_CONNECTED };
  if (!session.userId) return { ok: false, message: "Silakan login terlebih dahulu" };
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return { ok: false, message: "Booking tidak ditemukan" };
  }

  const supabase = await createClient();

  // FIND booking berdasarkan booking ID (hanya booking milik user ini)
  const { data: booking } = await supabase
    .from("booking_details")
    .select("id, facility_slug, facility_name, booking_date, start_hour")
    .eq("id", bookingId)
    .eq("user_id", session.userId)
    .maybeSingle();

  // IF booking tidak ditemukan OR booking bukan milik user
  if (!booking) return { ok: false, message: "Booking tidak ditemukan" };

  // Status harus Aktif dan jam main belum dimulai -> dicek oleh fungsi SQL cancel_booking:
  //   "Hanya booking aktif yang dapat dibatalkan"
  //   "Pembatalan ditolak: waktu bermain sudah dimulai"
  const { error } = await supabase.rpc("cancel_booking", { p_booking_id: bookingId });
  if (error) return { ok: false, message: friendlyDbError(error) };

  // OUTPUT status pembatalan dan ketersediaan fasilitas terbaru
  const slotText = `${booking.facility_name} ${formatDateDashed(booking.booking_date)} ${slotLabel(booking.start_hour)}`;
  let detail = `Slot ${slotText} kembali Tersedia.`;
  const { data: slots } = await supabase.rpc("get_availability", {
    p_facility_slug: booking.facility_slug,
    p_date: booking.booking_date,
  });
  const slot = ((slots ?? []) as { start_hour: number; status: SlotStatus }[]).find(
    (row) => Number(row.start_hour) === booking.start_hour,
  );
  if (slot) detail = `Status slot ${slotText} sekarang: ${slot.status}.`;

  // Muat ulang halaman supaya daftar booking menampilkan status terbaru
  refresh();
  return { ok: true, message: "Booking berhasil dibatalkan", detail };
}
