"use client";

import { useState, useTransition } from "react";
import { adminCancelBooking, closeSlot, reopenSlot } from "@/app/actions/admin";
import { BookingDetailsModal } from "@/components/booking-details-modal";
import { StatusText } from "@/components/status-text";
import { showToast } from "@/components/toaster";
import { SLOT_HOURS } from "@/lib/constants";
import { bookingCode, slotLabel } from "@/lib/format";
import { isSlotPast } from "@/lib/time";
import type { ActionResult, BookingDetail, Facility, SlotBlock } from "@/lib/types";

type Props = {
  date: string;
  now: { date: string; hour: number };
  facilities: Facility[];
  bookings: BookingDetail[];
  blocks: SlotBlock[];
};

type Editing = { key: string; mode: "cancel" | "close" } | null;

const smallButton = "btn-pill h-7 px-3 text-[12px] font-medium";

/**
 * Tabel jadwal harian: baris = 13 slot, kolom = fasilitas.
 * Admin bisa membatalkan booking, menutup slot (dengan alasan), dan membuka lagi slot.
 */
export function ScheduleBoard({ date, now, facilities, bookings, blocks }: Props) {
  const [editing, setEditing] = useState<Editing>(null);
  const [reason, setReason] = useState("Maintenance");
  const [detail, setDetail] = useState<BookingDetail | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeBookings = bookings.filter((booking) => booking.status === "Aktif");

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await action();
      showToast(result.message, result.ok ? "success" : "error", result.detail);
      if (result.ok) setEditing(null);
    });
  }

  function renderCell(facility: Facility, startHour: number) {
    const key = `${facility.id}-${startHour}`;
    const booking = activeBookings.find(
      (item) => item.facility_id === facility.id && item.start_hour === startHour,
    );
    const block = blocks.find(
      (item) => item.facility_id === facility.id && item.start_hour === startHour,
    );
    const past = isSlotPast(date, startHour, now);

    // 1. Ada booking aktif: tampilkan kode, nama pemesan, dan tombol Batalkan
    if (booking) {
      const confirming = editing?.key === key && editing.mode === "cancel";
      return (
        <div className="space-y-1">
          <span className="text-[12px] font-semibold text-terisi">Terisi</span>
          <button
            type="button"
            onClick={() => setDetail(booking)}
            className="block text-left font-bold underline-offset-2 hover:underline"
          >
            {bookingCode(booking.id)}
          </button>
          <p className="text-[12px] leading-snug text-white/80">
            {booking.full_name}
            <br />({booking.binusian_id})
          </p>
          {booking.can_cancel ? (
            confirming ? (
              <div className="space-y-1.5 pt-1">
                <p className="text-[12px]">Batalkan booking ini?</p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => run(() => adminCancelBooking(booking.id))}
                    className={smallButton}
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setEditing(null)}
                    className={smallButton}
                  >
                    Tidak
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditing({ key, mode: "cancel" })}
                className={`${smallButton} mt-1`}
              >
                Batalkan
              </button>
            )
          ) : (
            <p className="text-[12px] text-white/55">
              {booking.display_status === "Selesai" ? "Selesai" : "Sedang berlangsung"}
            </p>
          )}
        </div>
      );
    }

    // 2. Slot ditutup admin: tampilkan alasan + tombol Buka lagi
    if (block) {
      return (
        <div className="space-y-1">
          <span className="text-[12px] font-semibold text-tidak-tersedia">Ditutup</span>
          <p className="text-[12px] leading-snug text-white/80">{block.reason}</p>
          {!past && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(() => reopenSlot(block.id))}
              className={`${smallButton} mt-1`}
            >
              Buka lagi
            </button>
          )}
        </div>
      );
    }

    // 3. Jam sudah lewat
    if (past) return <span className="text-[12px] text-white/45">Lewat</span>;

    // Fasilitas nonaktif
    if (!facility.is_active) return <span className="text-[12px] text-white/45">Nonaktif</span>;

    // 4. Tersedia: tombol Tutup slot (dengan alasan)
    if (editing?.key === key && editing.mode === "close") {
      return (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            run(() => closeSlot(facility.id, date, startHour, reason));
          }}
          className="space-y-1.5"
        >
          <label className="block text-[12px]" htmlFor={`reason-${key}`}>
            Alasan ditutup
          </label>
          <input
            id={`reason-${key}`}
            value={reason}
            maxLength={100}
            autoFocus
            onChange={(event) => setReason(event.target.value)}
            className="field h-8 text-[12px]"
          />
          <div className="flex gap-1.5">
            <button type="submit" disabled={isPending} className={smallButton}>
              Simpan
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setEditing(null)}
              className={smallButton}
            >
              Batal
            </button>
          </div>
        </form>
      );
    }

    return (
      <div className="space-y-1">
        <span className="text-[12px] font-semibold text-tersedia">Tersedia</span>
        <button
          type="button"
          onClick={() => {
            setReason("Maintenance");
            setEditing({ key, mode: "close" });
          }}
          className={`${smallButton} block`}
        >
          Tutup slot
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="glass mt-6 overflow-x-auto rounded-[20px]">
        <table className="data-table min-w-[880px]">
          <caption className="sr-only">Jadwal harian fasilitas</caption>
          <thead>
            <tr>
              <th scope="col" className="w-[130px]">Slot</th>
              {facilities.map((facility) => (
                <th key={facility.id} scope="col">
                  {facility.name}
                  {!facility.is_active && (
                    <span className="ml-1 text-[11px] font-medium text-white/55">(Nonaktif)</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SLOT_HOURS.map((startHour) => (
              <tr key={startHour}>
                <th scope="row" className="whitespace-nowrap text-[13px]">
                  {slotLabel(startHour)}
                </th>
                {facilities.map((facility) => (
                  <td key={facility.id}>{renderCell(facility, startHour)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-10 text-lg font-bold">Semua booking pada tanggal ini</h3>
      <p className="mt-1 text-sm text-white/65">Klik baris untuk melihat detail booking.</p>

      {bookings.length === 0 ? (
        <p className="glass mt-4 rounded-[12px] px-5 py-8 text-center text-white/75">
          Tidak ada booking pada tanggal ini.
        </p>
      ) : (
        <div className="glass mt-4 overflow-x-auto rounded-[20px]">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>
                <th scope="col">Booking ID</th>
                <th scope="col">Slot Waktu</th>
                <th scope="col">Fasilitas</th>
                <th scope="col">Nama User (ID)</th>
                <th scope="col">Aktivitas</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr
                  key={booking.id}
                  tabIndex={0}
                  onClick={() => setDetail(booking)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setDetail(booking);
                    }
                  }}
                  className="cursor-pointer hover:bg-white/5 focus-visible:bg-white/10 focus-visible:outline-none"
                >
                  <td className="font-semibold">{bookingCode(booking.id)}</td>
                  <td className="whitespace-nowrap">{slotLabel(booking.start_hour)}</td>
                  <td>{booking.facility_name}</td>
                  <td>
                    {booking.full_name} ({booking.binusian_id})
                  </td>
                  <td>{booking.activity_type}</td>
                  <td>
                    <StatusText status={booking.display_status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detail && <BookingDetailsModal booking={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
