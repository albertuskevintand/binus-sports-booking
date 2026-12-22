"use client";

import { Modal } from "./modal";
import { PageTitle } from "./page-title";
import { STATUS_COLORS } from "@/lib/constants";
import { bookingCode, formatDateSlash, orDash, slotLabel } from "@/lib/format";
import type { BookingDetail } from "@/lib/types";

type Props = {
  booking: BookingDetail;
  onClose: () => void;
  /** Banner hijau di atas kartu, misal "Booking berhasil dibuat!" */
  banner?: string;
};

/** Modal "BOOKING DETAILS" (desain 06-booking-details.png) */
export function BookingDetailsModal({ booking, onClose, banner }: Props) {
  const rows: { label: string; value: string; color?: string }[] = [
    { label: "Booking ID", value: bookingCode(booking.id) },
    { label: "Facility", value: booking.facility_name },
    { label: "Date", value: formatDateSlash(booking.booking_date) },
    { label: "Time Slot", value: slotLabel(booking.start_hour) },
    { label: "Full Name", value: booking.full_name },
    { label: "ID", value: booking.binusian_id },
    { label: "Activity Type", value: orDash(booking.activity_type) },
    { label: "Purpose", value: orDash(booking.purpose) },
    { label: "Additional Request", value: orDash(booking.additional_request) },
    { label: "Special Notes", value: orDash(booking.special_notes) },
    {
      label: "Status",
      value: booking.display_status,
      color: STATUS_COLORS[booking.display_status],
    },
  ];

  return (
    <Modal onClose={onClose} labelledBy="booking-details-title">
      <div className="w-full max-w-[483px]">
        <PageTitle
          as="h2"
          id="booking-details-title"
          first="BOOKING"
          second="DETAILS"
          className="mb-6 sm:mb-10"
        />
        {banner && (
          <p role="status" className="alert alert-success mb-4 text-center font-semibold">
            {banner}
          </p>
        )}
        <div className="glass rounded-[32px] px-7 pb-7 pt-8 sm:rounded-[40px] sm:px-10">
          <dl className="space-y-2.5">
            {rows.map((row) => (
              <div key={row.label}>
                <dt className="text-[15px] font-bold leading-snug">{row.label}</dt>
                <dd
                  className="break-words text-[14px] font-light leading-snug text-white/90"
                  style={row.color ? { color: row.color, fontWeight: 500 } : undefined}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-7 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="btn-pill h-[45px] w-[103px] text-sm font-medium"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
