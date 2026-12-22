// Tipe data yang sama dengan tabel/view di docs/supabase-schema.sql

export type UserRole = "user" | "admin";
export type UserType = "Mahasiswa" | "Dosen" | "Staf";

export type Profile = {
  id: string;
  full_name: string;
  binusian_id: string;
  user_type: UserType;
  role: UserRole;
  created_at?: string;
};

export type Facility = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
};

/** Status slot pada proses Availability Checking */
export type SlotStatus = "Tersedia" | "Terisi" | "Tidak Tersedia";

export type Slot = {
  start_hour: number;
  status: SlotStatus;
};

/** Status yang disimpan di database */
export type BookingStatus = "Aktif" | "Dibatalkan";
/** Status yang ditampilkan ke user (Selesai = booking aktif yang jam mainnya sudah lewat) */
export type DisplayStatus = "Aktif" | "Selesai" | "Dibatalkan";

/** Satu baris dari view public.booking_details */
export type BookingDetail = {
  id: number;
  booking_code: string;
  user_id: string;
  full_name: string;
  binusian_id: string;
  user_type: UserType;
  facility_id: number;
  facility_slug: string;
  facility_name: string;
  booking_date: string; // YYYY-MM-DD
  start_hour: number;
  activity_type: string;
  purpose: string | null;
  additional_request: string | null;
  special_notes: string | null;
  status: BookingStatus;
  display_status: DisplayStatus;
  can_cancel: boolean;
  created_at: string;
  cancelled_at: string | null;
};

export type SlotBlock = {
  id: number;
  facility_id: number;
  block_date: string;
  start_hour: number;
  reason: string;
};

/** Hasil umum server action (untuk tombol-tombol aksi) */
export type ActionResult = {
  ok: boolean;
  message: string;
  detail?: string;
};

/** State form yang dipakai bersama useActionState */
export type FormState = {
  status: "idle" | "error" | "success";
  message: string;
  /** naik setiap kali form dikirim, dipakai untuk menampilkan ulang pesan */
  attempt: number;
};

export const initialFormState: FormState = {
  status: "idle",
  message: "",
  attempt: 0,
};
