"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { cancelBooking } from "@/app/actions/booking";
import { BookingDetailsModal } from "@/components/booking-details-modal";
import { CancelConfirmModal } from "@/components/cancel-confirm-modal";
import { StatusText } from "@/components/status-text";
import { showToast } from "@/components/toaster";
import { bookingCodeSpaced, formatDateDashed, slotLabel } from "@/lib/format";
import type { BookingDetail } from "@/lib/types";

type Props = {
  bookings: BookingDetail[];
  /** Booking yang baru dibuat: modal detail langsung dibuka */
  created: BookingDetail | null;
  hasFilter: boolean;
};

/** Alasan tombol Cancel dinonaktifkan (ditampilkan sebagai tooltip) */
function cancelDisabledReason(booking: BookingDetail): string | null {
  if (booking.can_cancel) return null;
  if (booking.status === "Dibatalkan") return "Booking sudah dibatalkan";
  return "Pembatalan ditolak: waktu bermain sudah dimulai";
}

/** Hapus ?created= dari URL setelah modal konfirmasi ditutup */
function clearCreatedParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("created")) return;
  url.searchParams.delete("created");
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

export function HistoryList({ bookings, created, hasFilter }: Props) {
  const [detail, setDetail] = useState<BookingDetail | null>(created);
  const [detailBanner, setDetailBanner] = useState(created ? "Booking berhasil dibuat!" : "");
  const [toCancel, setToCancel] = useState<BookingDetail | null>(null);
  const [cancelError, setCancelError] = useState("");
  const [isCancelling, startCancel] = useTransition();

  function closeDetail() {
    setDetail(null);
    setDetailBanner("");
    clearCreatedParam();
  }

  // ===================================================================
  // Proses 4: Booking Cancellation
  // ===================================================================
  function confirmCancel() {
    if (!toCancel) return;
    const bookingId = toCancel.id;
    startCancel(async () => {
      const result = await cancelBooking(bookingId);
      if (result.ok) {
        setToCancel(null);
        showToast(result.message, "success", result.detail);
      } else {
        setCancelError(result.message);
      }
    });
  }

  function rejectCancel() {
    setToCancel(null);
    showToast("Booking tidak dibatalkan", "info");
  }

  if (bookings.length === 0) {
    return (
      <>
        <div className="glass mt-8 rounded-[12px] px-6 py-12 text-center">
          {hasFilter ? (
            <p className="text-white/80">Tidak ada booking yang cocok dengan pencarian.</p>
          ) : (
            <>
              <p className="text-white/80">Anda belum memiliki booking.</p>
              <Link href="/book" className="btn-pill mt-6 h-[45px] px-8 text-sm font-medium">
                Book Facility
              </Link>
            </>
          )}
        </div>
        {detail && <BookingDetailsModal booking={detail} banner={detailBanner} onClose={closeDetail} />}
      </>
    );
  }

  return (
    <>
      <ul className="mt-5 space-y-5 lg:mt-[20px] lg:space-y-[36px]">
        {bookings.map((booking) => {
          const disabledReason = cancelDisabledReason(booking);
          return (
            <li
              key={booking.id}
              className="glass rounded-[12px] px-5 pb-6 pt-5 sm:px-[27px] sm:pb-[30px] sm:pt-[30px]"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="min-w-0 space-y-1.5 sm:space-y-[10px]">
                  <p className="text-[16px] font-bold">{bookingCodeSpaced(booking.id)}</p>
                  <p className="text-[15px] sm:text-[16px]">
                    {booking.facility_name} | {formatDateDashed(booking.booking_date)} |{" "}
                    {slotLabel(booking.start_hour)}
                  </p>
                  <p className="text-[15px] font-light text-white/80 sm:text-[16px]">
                    {booking.activity_type}
                  </p>
                </div>
                <StatusText
                  status={booking.display_status}
                  className="order-first text-[15px] sm:order-none sm:mr-3 sm:mt-1 sm:text-[16px]"
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-3 sm:mt-[18px] sm:gap-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    setDetailBanner("");
                    setDetail(booking);
                  }}
                  className="btn-pill h-[43px] w-[162px] text-[14px] font-medium"
                >
                  View Details
                </button>
                <span title={disabledReason ?? undefined} className="inline-flex">
                  <button
                    type="button"
                    disabled={Boolean(disabledReason)}
                    aria-label={
                      disabledReason ? `Cancel (tidak tersedia: ${disabledReason})` : "Cancel booking"
                    }
                    onClick={() => {
                      setCancelError("");
                      setToCancel(booking);
                    }}
                    className="btn-pill h-[43px] w-[101px] text-[14px] font-medium"
                  >
                    Cancel
                  </button>
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {detail && <BookingDetailsModal booking={detail} banner={detailBanner} onClose={closeDetail} />}

      {toCancel && (
        <CancelConfirmModal
          booking={toCancel}
          pending={isCancelling}
          error={cancelError}
          onYes={confirmCancel}
          onNo={rejectCancel}
        />
      )}
    </>
  );
}
