"use server";

import { refresh } from "next/cache";
import { getSession } from "@/lib/auth";
import {
  FACILITY_IMAGE_OPTIONS,
  FIRST_SLOT_HOUR,
  LAST_SLOT_HOUR,
} from "@/lib/constants";
import { DB_NOT_CONNECTED, friendlyDbError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isSlotPast, isValidDateString } from "@/lib/time";
import type { ActionResult, FormState, UserRole } from "@/lib/types";

const ADMIN_ONLY = "Akses ditolak, halaman tersebut hanya untuk admin";

/**
 * Setiap aksi admin memeriksa ulang role di server (tombol di halaman saja tidak cukup).
 * Database juga menolak lewat Row Level Security jika bukan admin.
 */
async function adminContext(): Promise<
  { ok: true; userId: string } | { ok: false; message: string }
> {
  const session = await getSession();
  if (!session.configured) return { ok: false, message: DB_NOT_CONNECTED };
  if (!session.userId || session.profile?.role !== "admin") return { ok: false, message: ADMIN_ONLY };
  return { ok: true, userId: session.userId };
}

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function formFail(prev: FormState, message: string): FormState {
  return { status: "error", message, attempt: prev.attempt + 1 };
}

const allowedImages = new Set(FACILITY_IMAGE_OPTIONS.map((option) => option.value));

// =====================================================================
// IPO 13: KELOLA DATA BOOKING - admin membatalkan booking user (Proses 4)
// =====================================================================
export async function adminCancelBooking(bookingId: number): Promise<ActionResult> {
  const admin = await adminContext();
  if (!admin.ok) return { ok: false, message: admin.message };
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return { ok: false, message: "Booking tidak ditemukan" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_booking", { p_booking_id: bookingId });
  if (error) return { ok: false, message: friendlyDbError(error) };

  refresh();
  return { ok: true, message: "Booking berhasil dibatalkan", detail: "Slot kembali Tersedia." };
}

// =====================================================================
// IPO 12: KELOLA JADWAL - tutup slot untuk maintenance / event
// =====================================================================
export async function closeSlot(
  facilityId: number,
  date: string,
  startHour: number,
  reason: string,
): Promise<ActionResult> {
  const admin = await adminContext();
  if (!admin.ok) return { ok: false, message: admin.message };

  const cleanReason = (reason ?? "").trim() || "Maintenance";
  if (!Number.isSafeInteger(facilityId) || !isValidDateString(date)) {
    return { ok: false, message: "Data slot tidak valid" };
  }
  if (!Number.isInteger(startHour) || startHour < FIRST_SLOT_HOUR || startHour > LAST_SLOT_HOUR) {
    return { ok: false, message: "Slot waktu tidak valid" };
  }
  if (cleanReason.length > 100) return { ok: false, message: "Alasan maksimal 100 karakter" };
  if (isSlotPast(date, startHour)) return { ok: false, message: "Waktu yang dipilih sudah lewat" };

  const supabase = await createClient();

  // Slot yang sudah dibooking tidak boleh ditutup sebelum booking-nya dibatalkan
  const { data: booked, error: bookedError } = await supabase
    .from("bookings")
    .select("id")
    .eq("facility_id", facilityId)
    .eq("booking_date", date)
    .eq("start_hour", startHour)
    .eq("status", "Aktif")
    .limit(1);
  if (bookedError) return { ok: false, message: friendlyDbError(bookedError) };
  if (booked && booked.length > 0) {
    return { ok: false, message: "Slot sudah dibooking. Batalkan booking-nya terlebih dahulu." };
  }

  const { error } = await supabase.from("slot_blocks").insert({
    facility_id: facilityId,
    block_date: date,
    start_hour: startHour,
    reason: cleanReason,
    created_by: admin.userId,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, message: "Slot ini sudah ditutup" };
    return { ok: false, message: friendlyDbError(error) };
  }

  refresh();
  return { ok: true, message: "Slot berhasil ditutup", detail: `Alasan: ${cleanReason}` };
}

export async function reopenSlot(blockId: number): Promise<ActionResult> {
  const admin = await adminContext();
  if (!admin.ok) return { ok: false, message: admin.message };
  if (!Number.isSafeInteger(blockId) || blockId <= 0) {
    return { ok: false, message: "Data slot tidak ditemukan" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("slot_blocks").delete().eq("id", blockId).select("id");
  if (error) return { ok: false, message: friendlyDbError(error) };
  if (!data || data.length === 0) return { ok: false, message: "Data slot tidak ditemukan" };

  refresh();
  return { ok: true, message: "Slot dibuka lagi dan kembali Tersedia" };
}

// =====================================================================
// IPO 11: KELOLA FASILITAS OLAHRAGA (tambah / ubah / nonaktifkan)
// =====================================================================
export async function updateFacility(prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await adminContext();
  if (!admin.ok) return formFail(prev, admin.message);

  const id = Number(text(formData, "id"));
  const name = text(formData, "name");
  const description = text(formData, "description");
  const imageUrl = text(formData, "image_url");

  if (!Number.isSafeInteger(id) || id <= 0) return formFail(prev, "Fasilitas tidak ditemukan");
  if (!name) return formFail(prev, "Nama fasilitas harus diisi");
  if (name.length > 60) return formFail(prev, "Nama fasilitas maksimal 60 karakter");
  if (description.length > 200) return formFail(prev, "Deskripsi maksimal 200 karakter");
  if (imageUrl && !allowedImages.has(imageUrl)) return formFail(prev, "Gambar tidak valid");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("facilities")
    .update({ name, description: description || null, image_url: imageUrl || null })
    .eq("id", id)
    .select("id");
  if (error) return formFail(prev, friendlyDbError(error));
  if (!data || data.length === 0) return formFail(prev, "Fasilitas tidak ditemukan");

  refresh();
  return { status: "success", message: "Data fasilitas disimpan", attempt: prev.attempt + 1 };
}

export async function setFacilityActive(facilityId: number, active: boolean): Promise<ActionResult> {
  const admin = await adminContext();
  if (!admin.ok) return { ok: false, message: admin.message };
  if (!Number.isSafeInteger(facilityId) || facilityId <= 0) {
    return { ok: false, message: "Fasilitas tidak ditemukan" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("facilities")
    .update({ is_active: Boolean(active) })
    .eq("id", facilityId)
    .select("name");
  if (error) return { ok: false, message: friendlyDbError(error) };
  if (!data || data.length === 0) return { ok: false, message: "Fasilitas tidak ditemukan" };

  refresh();
  const name = (data[0] as { name: string }).name;
  return {
    ok: true,
    message: active ? `${name} diaktifkan` : `${name} dinonaktifkan`,
    detail: active ? "Fasilitas bisa dibooking lagi." : "Semua slot fasilitas ini menjadi Tidak Tersedia.",
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export async function addFacility(prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await adminContext();
  if (!admin.ok) return formFail(prev, admin.message);

  const name = text(formData, "name");
  const slug = slugify(text(formData, "slug") || name);
  const description = text(formData, "description");
  const imageUrl = text(formData, "image_url");

  if (!name) return formFail(prev, "Nama fasilitas harus diisi");
  if (name.length > 60) return formFail(prev, "Nama fasilitas maksimal 60 karakter");
  if (!slug) return formFail(prev, "Slug hanya boleh berisi huruf, angka, dan tanda -");
  if (description.length > 200) return formFail(prev, "Deskripsi maksimal 200 karakter");
  if (imageUrl && !allowedImages.has(imageUrl)) return formFail(prev, "Gambar tidak valid");

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("facilities")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  const nextOrder = ((last?.[0] as { sort_order: number } | undefined)?.sort_order ?? 0) + 1;

  const { error } = await supabase.from("facilities").insert({
    slug,
    name,
    description: description || null,
    image_url: imageUrl || null,
    sort_order: nextOrder,
  });
  if (error) {
    if (error.code === "23505") return formFail(prev, `Slug "${slug}" sudah dipakai fasilitas lain`);
    return formFail(prev, friendlyDbError(error));
  }

  refresh();
  return { status: "success", message: `Fasilitas ${name} ditambahkan`, attempt: prev.attempt + 1 };
}

// =====================================================================
// Kelola user: ubah role user <-> admin
// =====================================================================
export async function setUserRole(userId: string, role: UserRole): Promise<ActionResult> {
  const admin = await adminContext();
  if (!admin.ok) return { ok: false, message: admin.message };
  if (role !== "admin" && role !== "user") return { ok: false, message: "Role tidak valid" };
  if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) {
    return { ok: false, message: "User tidak ditemukan" };
  }
  if (userId === admin.userId) {
    return { ok: false, message: "Admin tidak bisa mengubah role dirinya sendiri" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("full_name");
  if (error) return { ok: false, message: friendlyDbError(error) };
  if (!data || data.length === 0) return { ok: false, message: "User tidak ditemukan" };

  refresh();
  const name = (data[0] as { full_name: string }).full_name;
  return { ok: true, message: `${name} sekarang ${role === "admin" ? "Admin" : "User"}` };
}
