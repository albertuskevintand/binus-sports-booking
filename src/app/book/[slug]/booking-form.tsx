"use client";

import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createBooking } from "@/app/actions/booking";
import {
  ACTIVITY_TYPES,
  AVAILABILITY_REFRESH_MS,
  MAX_TEXT_LENGTH,
  SLOT_COLORS,
  SLOT_HOURS,
} from "@/lib/constants";
import { submitWithoutReset } from "@/lib/form";
import { formatDateDashed, formatDateLong, slotLabel } from "@/lib/format";
import { withNotice } from "@/lib/notices";
import { formatClockWIB, isValidDateString } from "@/lib/time";
import { initialFormState, type FormState, type Slot, type SlotStatus } from "@/lib/types";

type Props = {
  facility: { slug: string; name: string };
  profile: { fullName: string; binusianId: string };
  /** Hari ini dalam WIB (YYYY-MM-DD) */
  today: string;
  defaultDate: string;
  initialSlots: Slot[];
  initialUpdatedAt: string;
};

type Availability = {
  date: string;
  slots: Slot[];
  updatedAt: string;
  error: string;
};

function Field({
  label,
  htmlFor,
  hint,
  note,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-[14px]">
      <label htmlFor={htmlFor} className="mb-[7px] block text-[15px]">
        {label}
        {hint && <span className="ml-1.5 text-[10px] text-white/55">{hint}</span>}
      </label>
      {children}
      {note && <p className="mt-1.5 text-[11px] leading-snug text-white/55">{note}</p>}
    </div>
  );
}

export function BookingForm({
  facility,
  profile,
  today,
  defaultDate,
  initialSlots,
  initialUpdatedAt,
}: Props) {
  const router = useRouter();
  const [date, setDate] = useState(defaultDate);
  const [hour, setHour] = useState("");
  const [availability, setAvailability] = useState<Availability>({
    date: defaultDate,
    slots: initialSlots,
    updatedAt: initialUpdatedAt,
    error: "",
  });
  const [dismissedAttempt, setDismissedAttempt] = useState(0);
  const slotSelectRef = useRef<HTMLSelectElement>(null);

  // ===================================================================
  // Proses 3: Facility Availability Checking
  // Ambil 13 slot + status dari /api/availability
  // ===================================================================
  const loadAvailability = useCallback(
    async (targetDate: string, signal?: AbortSignal) => {
      try {
        const response = await fetch(
          `/api/availability?facility=${encodeURIComponent(facility.slug)}&date=${encodeURIComponent(targetDate)}`,
          { cache: "no-store", signal },
        );
        const body = (await response.json()) as { slots?: Slot[]; updatedAt?: string; error?: string };
        setAvailability({
          date: targetDate,
          slots: response.ok ? (body.slots ?? []) : [],
          updatedAt: body.updatedAt ?? new Date().toISOString(),
          error: response.ok ? "" : (body.error ?? "Gagal memuat ketersediaan"),
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setAvailability((previous) => ({
          ...previous,
          date: targetDate,
          slots: previous.date === targetDate ? previous.slots : [],
          error: "Gagal memuat ketersediaan. Periksa koneksi internet.",
        }));
      }
    },
    [facility.slug],
  );

  // Tanggal kosong atau sebelum hari ini -> "Tanggal tidak valid"
  const dateIsValid = isValidDateString(date) && date >= today;

  // BR-08: muat ulang otomatis tiap 15 detik (tanpa refresh manual)
  useEffect(() => {
    if (!dateIsValid) return;
    const controller = new AbortController();
    const reload = () => void loadAvailability(date, controller.signal);
    reload();
    const timer = window.setInterval(reload, AVAILABILITY_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [date, dateIsValid, loadAvailability]);

  // ===================================================================
  // Proses 2: Sports Facility Booking (validasi di server action + database)
  // ===================================================================
  const [state, formAction, pending] = useActionState(
    async (previous: FormState, formData: FormData) => {
      const result = await createBooking(previous, formData);
      // Jika gagal: ketersediaan dimuat ulang supaya user bisa memilih slot lain
      const submittedDate = String(formData.get("date") ?? "");
      if (isValidDateString(submittedDate) && submittedDate >= today) {
        void loadAvailability(submittedDate);
      }
      return result;
    },
    initialFormState,
  );

  const slotsReady = availability.date === date && !availability.error;
  const statusOf = (startHour: number): SlotStatus | null =>
    slotsReady
      ? (availability.slots.find((slot) => slot.start_hour === startHour)?.status ?? null)
      : null;
  const selectedStatus = hour ? statusOf(Number(hour)) : null;
  const showRetryPrompt = state.status === "error" && state.attempt !== dismissedAttempt;

  return (
    <div className="mt-8 flex flex-col items-center gap-8 lg:mt-10 lg:flex-row lg:items-start lg:justify-center lg:gap-10">
      {/* Kartu form booking (484 px, sesuai Figma) */}
      <form
        onSubmit={submitWithoutReset(formAction)}
        noValidate
        className="glass w-full max-w-[484px] rounded-[32px] px-6 pb-8 pt-9 sm:rounded-[40px] sm:px-[53px]"
      >
        <input type="hidden" name="facility" value={facility.slug} />

        <Field
          label="Date"
          htmlFor="date"
          hint={dateIsValid ? `(${formatDateDashed(date)})` : "(DD - MM - YYYY)"}
        >
          <input
            id="date"
            name="date"
            type="date"
            min={today}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="field"
          />
        </Field>

        <Field
          label="Choose Time Slot"
          htmlFor="start_hour"
          note="Bookings are in 1-hour slots, e.g. 06.00 = 06.00–07.00"
        >
          <select
            ref={slotSelectRef}
            id="start_hour"
            name="start_hour"
            value={hour}
            onChange={(event) => setHour(event.target.value)}
            aria-describedby={selectedStatus && selectedStatus !== "Tersedia" ? "slot_warning" : undefined}
            className="field"
          >
            <option value="">-</option>
            {SLOT_HOURS.map((startHour) => {
              const status = statusOf(startHour);
              const unavailable = status !== null && status !== "Tersedia";
              return (
                <option
                  key={startHour}
                  value={startHour}
                  disabled={unavailable && String(startHour) !== hour}
                >
                  {slotLabel(startHour)}
                  {unavailable ? ` (${status})` : ""}
                </option>
              );
            })}
          </select>
          {selectedStatus && selectedStatus !== "Tersedia" && (
            <p id="slot_warning" className="mt-1.5 text-[11px] text-terisi">
              Slot ini sekarang {selectedStatus}. Silakan pilih slot lain.
            </p>
          )}
        </Field>

        <Field label="Full Name" htmlFor="full_name">
          <input id="full_name" value={profile.fullName} readOnly className="field" />
        </Field>

        <Field label="ID" htmlFor="binusian_id">
          <input id="binusian_id" value={profile.binusianId} readOnly className="field" />
        </Field>

        <Field label="Activity Type" htmlFor="activity_type">
          <select id="activity_type" name="activity_type" defaultValue="" className="field">
            <option value="">-</option>
            {ACTIVITY_TYPES.map((activity) => (
              <option key={activity} value={activity}>
                {activity}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Purpose" htmlFor="purpose">
          <input id="purpose" name="purpose" maxLength={MAX_TEXT_LENGTH} className="field" />
        </Field>

        <Field label="Additional Request" htmlFor="additional_request">
          <input
            id="additional_request"
            name="additional_request"
            maxLength={MAX_TEXT_LENGTH}
            className="field"
          />
        </Field>

        <Field label="Special Notes" htmlFor="special_notes">
          <input id="special_notes" name="special_notes" maxLength={MAX_TEXT_LENGTH} className="field" />
        </Field>

        {/* Jika gagal: tampilkan pesan + "Ingin mencoba slot lain? (Y/N)" */}
        {showRetryPrompt && (
          <div role="alert" className="alert alert-error mt-5">
            <p className="font-semibold">{state.message}</p>
            <p className="mt-2">Ingin mencoba slot lain?</p>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setDismissedAttempt(state.attempt);
                  slotSelectRef.current?.focus();
                }}
                className="btn-pill h-9 w-[80px] text-sm font-medium"
              >
                Ya
              </button>
              <button
                type="button"
                onClick={() => router.push(withNotice("/book", "booking_aborted"))}
                className="btn-pill h-9 w-[80px] text-sm font-medium"
              >
                Tidak
              </button>
            </div>
          </div>
        )}

        <div className="mt-7 text-center">
          <button
            type="submit"
            disabled={pending}
            className="cursor-pointer text-[16px] font-bold tracking-wide underline-offset-4 hover:underline disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "MEMPROSES..." : "CREATE BOOKING"}
          </button>
        </div>
      </form>

      {/* Panel ketersediaan (Proses 3) */}
      <aside
        aria-labelledby="availability-title"
        className="glass w-full max-w-[484px] rounded-[32px] p-6 sm:p-8 lg:sticky lg:top-8 lg:max-w-[400px]"
      >
        <h2 id="availability-title" className="text-lg font-bold">
          Ketersediaan {facility.name}
        </h2>
        <p className="mt-1 text-sm text-white/70">{dateIsValid ? formatDateLong(date) : "-"}</p>

        {!dateIsValid ? (
          <p role="alert" className="alert alert-error mt-4">
            {date ? "Tanggal tidak valid" : "Fasilitas dan tanggal harus diisi"}
          </p>
        ) : (
          availability.error &&
          availability.date === date && (
            <p role="alert" className="alert alert-error mt-4">
              {availability.error}
            </p>
          )
        )}

        {dateIsValid && (
          <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
            {SLOT_HOURS.map((startHour) => {
              const status = statusOf(startHour);
              const color = status ? SLOT_COLORS[status] : "#FFFFFF";
              const selected = hour === String(startHour);
              return (
                <li key={startHour}>
                  <button
                    type="button"
                    disabled={status !== "Tersedia"}
                    aria-pressed={selected}
                    onClick={() => setHour(String(startHour))}
                    title={status === "Tersedia" ? "Klik untuk memilih slot ini" : (status ?? "")}
                    className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition enabled:cursor-pointer enabled:hover:brightness-125 disabled:cursor-not-allowed ${selected ? "ring-2 ring-white" : ""}`}
                    style={{ borderColor: `${color}99`, backgroundColor: `${color}1f` }}
                  >
                    <span className="block font-semibold text-white">{slotLabel(startHour)}</span>
                    <span className="block font-medium" style={{ color }}>
                      {status ?? (availability.error ? "-" : "Memuat...")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75">
          {(Object.keys(SLOT_COLORS) as SlotStatus[]).map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: SLOT_COLORS[status] }}
              />
              {status}
            </li>
          ))}
        </ul>

        <p className="mt-4 text-xs leading-relaxed text-white/60">
          Klik slot Tersedia untuk memilihnya. Diperbarui otomatis tiap 15 detik.
          <br />
          Terakhir diperbarui: {formatClockWIB(new Date(availability.updatedAt))} WIB
        </p>
      </aside>
    </div>
  );
}
