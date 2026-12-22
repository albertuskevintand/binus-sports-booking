"use client";

import Image from "next/image";
import { useActionState, useRef, useTransition } from "react";
import { addFacility, setFacilityActive, updateFacility } from "@/app/actions/admin";
import { showToast } from "@/components/toaster";
import { FACILITY_IMAGE_OPTIONS } from "@/lib/constants";
import { submitWithoutReset } from "@/lib/form";
import { safeImageSrc } from "@/lib/queries";
import { initialFormState, type Facility, type FormState } from "@/lib/types";

type Props = {
  facilities: Facility[];
  upcomingCounts: Record<number, number>;
};

const labelClass = "block text-[13px] font-medium text-white/85";
const inputClass = "field mt-1.5 h-10 text-sm";

function FormMessage({ state }: { state: FormState }) {
  if (state.status === "idle") return null;
  return (
    <p
      key={state.attempt}
      role={state.status === "error" ? "alert" : "status"}
      className={`text-sm ${state.status === "error" ? "text-terisi" : "text-aktif"}`}
    >
      {state.message}
    </p>
  );
}

function ImageOptions() {
  return (
    <>
      <option value="">(tanpa gambar)</option>
      {FACILITY_IMAGE_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </>
  );
}

function FacilityRow({ facility, upcoming }: { facility: Facility; upcoming: number }) {
  const [state, formAction, pending] = useActionState(updateFacility, initialFormState);
  const [toggling, startToggle] = useTransition();
  const imageSrc = safeImageSrc(facility.image_url);

  function toggleActive() {
    startToggle(async () => {
      const result = await setFacilityActive(facility.id, !facility.is_active);
      showToast(result.message, result.ok ? "success" : "error", result.detail);
    });
  }

  return (
    <li className="glass rounded-[24px] p-5 sm:p-6">
      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        <div className="relative mx-auto h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/30 bg-white/5 md:mx-0">
          {imageSrc ? (
            <Image src={imageSrc} alt="" fill sizes="96px" className="object-contain p-1" />
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-white/50">No image</span>
          )}
        </div>

        <form
          onSubmit={submitWithoutReset(formAction)}
          noValidate
          className="grid flex-1 gap-3 sm:grid-cols-2"
        >
          <input type="hidden" name="id" value={facility.id} />
          <div>
            <label htmlFor={`name-${facility.id}`} className={labelClass}>Nama</label>
            <input
              id={`name-${facility.id}`}
              name="name"
              defaultValue={facility.name}
              maxLength={60}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={`image-${facility.id}`} className={labelClass}>Gambar</label>
            <select
              id={`image-${facility.id}`}
              name="image_url"
              defaultValue={imageSrc ?? ""}
              className={inputClass}
            >
              <ImageOptions />
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`desc-${facility.id}`} className={labelClass}>Deskripsi</label>
            <input
              id={`desc-${facility.id}`}
              name="description"
              defaultValue={facility.description ?? ""}
              maxLength={200}
              className={inputClass}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={pending} className="btn-pill h-9 px-6 text-sm font-medium">
              {pending ? "Menyimpan..." : "Simpan"}
            </button>
            <span className="text-xs text-white/50">Slug: /book/{facility.slug}</span>
            <FormMessage state={state} />
          </div>
        </form>

        <div className="flex flex-col gap-2 md:w-[190px]">
          <p className="text-sm">
            Status:{" "}
            <b className={facility.is_active ? "text-aktif" : "text-batal"}>
              {facility.is_active ? "Aktif" : "Nonaktif"}
            </b>
          </p>
          <button
            type="button"
            onClick={toggleActive}
            disabled={toggling}
            className="btn-pill h-9 px-5 text-sm font-medium"
          >
            {toggling ? "Memproses..." : facility.is_active ? "Nonaktifkan" : "Aktifkan"}
          </button>
          {facility.is_active && upcoming > 0 && (
            <p className="text-xs leading-snug text-white/60">
              Ada {upcoming} booking aktif mendatang. Menonaktifkan fasilitas tidak membatalkan booking
              tersebut.
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

function AddFacilityForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (previous: FormState, formData: FormData) => {
      const result = await addFacility(previous, formData);
      if (result.status === "success") formRef.current?.reset();
      return result;
    },
    initialFormState,
  );

  return (
    <form
      ref={formRef}
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      className="glass mt-8 rounded-[24px] p-5 sm:p-6"
    >
      <h3 className="text-lg font-bold">Tambah Fasilitas</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="new-name" className={labelClass}>Nama</label>
          <input id="new-name" name="name" maxLength={60} className={inputClass} />
        </div>
        <div>
          <label htmlFor="new-slug" className={labelClass}>Slug (opsional, untuk URL)</label>
          <input id="new-slug" name="slug" maxLength={40} placeholder="contoh: tenis-meja" className={inputClass} />
        </div>
        <div>
          <label htmlFor="new-image" className={labelClass}>Gambar</label>
          <select id="new-image" name="image_url" defaultValue="" className={inputClass}>
            <ImageOptions />
          </select>
        </div>
        <div>
          <label htmlFor="new-desc" className={labelClass}>Deskripsi</label>
          <input id="new-desc" name="description" maxLength={200} className={inputClass} />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn-pill h-9 px-6 text-sm font-medium">
          {pending ? "Menyimpan..." : "Tambah"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

// IPO 11: KELOLA FASILITAS OLAHRAGA - ubah data, aktifkan/nonaktifkan, tambah
export function FacilityManager({ facilities, upcomingCounts }: Props) {
  return (
    <>
      <p className="text-center text-sm text-white/70">
        Fasilitas nonaktif tampil redup di halaman Book Facility dan semua slotnya Tidak Tersedia.
      </p>
      <ul className="mt-6 space-y-5">
        {facilities.map((facility) => (
          <FacilityRow
            key={facility.id}
            facility={facility}
            upcoming={upcomingCounts[facility.id] ?? 0}
          />
        ))}
      </ul>
      <AddFacilityForm />
    </>
  );
}
