import type { DisplayStatus, Facility, SlotStatus, UserType } from "./types";

// BR-01 & BR-02: jam operasional 06.00 - 19.00, slot 1 jam, jam mulai 06.00 - 18.00
export const FIRST_SLOT_HOUR = 6;
export const LAST_SLOT_HOUR = 18;
export const SLOT_HOURS: number[] = Array.from(
  { length: LAST_SLOT_HOUR - FIRST_SLOT_HOUR + 1 },
  (_, index) => FIRST_SLOT_HOUR + index,
);
/** 13 slot per hari per fasilitas */
export const SLOTS_PER_DAY = SLOT_HOURS.length;

/** BR-08: panel ketersediaan dimuat ulang otomatis tiap 15 detik */
export const AVAILABILITY_REFRESH_MS = 15_000;

export const ACTIVITY_TYPES = [
  "Latihan Rutin",
  "Friendly Match",
  "Turnamen / Kompetisi",
  "Kegiatan UKM",
  "Perkuliahan / Kelas",
  "Rekreasi",
  "Lainnya",
] as const;

export const USER_TYPES: UserType[] = ["Mahasiswa", "Dosen", "Staf"];

export const DISPLAY_STATUSES: DisplayStatus[] = ["Aktif", "Selesai", "Dibatalkan"];

/** Warna status booking (PRD bagian 5) */
export const STATUS_COLORS: Record<DisplayStatus, string> = {
  Aktif: "#7ED48F",
  Selesai: "#7FB2E5",
  Dibatalkan: "#C8C8C8",
};

/** Warna status slot: Tersedia hijau, Terisi merah, Tidak Tersedia abu */
export const SLOT_COLORS: Record<SlotStatus, string> = {
  Tersedia: "#7ED48F",
  Terisi: "#F28B82",
  "Tidak Tersedia": "#9AA0A6",
};

/** Batas panjang teks opsional pada form booking */
export const MAX_TEXT_LENGTH = 300;

/**
 * Data fasilitas cadangan, sama dengan isi awal tabel facilities.
 * Dipakai hanya untuk pratinjau tampilan saat database belum terhubung.
 */
export const FALLBACK_FACILITIES: Facility[] = [
  { id: 1, slug: "basketball", name: "Basketball", description: "Lapangan basket indoor", image_url: "/facilities/basketball.png", is_active: true, sort_order: 1 },
  { id: 2, slug: "volleyball", name: "Volleyball", description: "Lapangan voli indoor", image_url: "/facilities/volleyball.png", is_active: true, sort_order: 2 },
  { id: 3, slug: "futsal", name: "Futsal", description: "Lapangan futsal indoor", image_url: "/facilities/futsal.png", is_active: true, sort_order: 3 },
  { id: 4, slug: "badminton", name: "Badminton Court", description: "Lapangan badminton indoor", image_url: "/facilities/badminton.png", is_active: true, sort_order: 4 },
];

/** Pilihan gambar untuk fasilitas (dipakai di halaman admin) */
export const FACILITY_IMAGE_OPTIONS = [
  { value: "/facilities/basketball.png", label: "Bola basket" },
  { value: "/facilities/volleyball.png", label: "Bola voli" },
  { value: "/facilities/futsal.png", label: "Bola futsal" },
  { value: "/facilities/badminton.png", label: "Kok badminton" },
];

export const CONTACT_URL = "https://binus.ac.id/malang/";
