"use client";

import { Modal } from "./modal";
import { bookingCode, formatDateDashed, slotLabel } from "@/lib/format";
import type { BookingDetail } from "@/lib/types";

type Props = {
  booking: BookingDetail;
  pending: boolean;
  /** Pesan error dari server (misal "Pembatalan ditolak: waktu bermain sudah dimulai") */
  error?: string;
  onYes: () => void;
  onNo: () => void;
};

/** Modal konfirmasi pembatalan (desain: 07-konfirmasi-cancel.png) */
export function CancelConfirmModal({ booking, pending, error, onYes, onNo }: Props) {
  return (
    <Modal onClose={pending ? () => {} : onNo} labelledBy="cancel-title" position="upper">
      <div className="w-full max-w-[720px] text-center">
        <h2
          id="cancel-title"
          className="text-[clamp(22px,3.4vw,40px)] font-bold uppercase leading-[1.2]"
        >
          ARE YOU SURE YOU WANT TO
          <br />
          CANCEL YOUR BOOKING?
        </h2>
        <p className="mt-3 text-sm text-white/75">
          {bookingCode(booking.id)} · {booking.facility_name} · {formatDateDashed(booking.booking_date)} ·{" "}
          {slotLabel(booking.start_hour)}
        </p>

        {error && (
          <p role="alert" className="alert alert-error mx-auto mt-5 max-w-md">
            {error}
          </p>
        )}

        <div className="mt-7 flex justify-center gap-[21px]">
          <button
            type="button"
            onClick={onYes}
            disabled={pending}
            className="btn-pill h-[45px] w-[102px] text-sm font-medium"
          >
            {pending ? "..." : "Yes"}
          </button>
          <button
            type="button"
            onClick={onNo}
            disabled={pending}
            autoFocus
            className="btn-pill h-[45px] w-[102px] text-sm font-medium"
          >
            No
          </button>
        </div>
      </div>
    </Modal>
  );
}
