import Image from "next/image";
import Link from "next/link";
import { safeImageSrc } from "@/lib/queries";
import type { Facility } from "@/lib/types";

/** Kartu fasilitas (278 x 415) dengan gambar bola yang sebagian terpotong keluar kartu */
export function FacilityCard({ facility }: { facility: Facility }) {
  // Di desain, kartu ke-4 cukup bertuliskan "BADMINTON"
  const label = facility.name.replace(/\s+court$/i, "");
  const imageSrc = safeImageSrc(facility.image_url);

  const content = (
    <>
      <span className="facility-name absolute inset-x-4 top-[46px] text-center text-[20px] uppercase italic leading-tight tracking-[0.12em]">
        {label}
      </span>
      {imageSrc && (
        <Image
          src={imageSrc}
          alt=""
          width={322}
          height={322}
          sizes="322px"
          // Kartu tampil di layar pertama, jadi gambar dimuat langsung (tidak ditunda)
          loading="eager"
          className="pointer-events-none absolute left-[-48px] top-[100px] h-auto w-[322px] max-w-none select-none"
        />
      )}
      {!facility.is_active && (
        <span className="absolute inset-x-6 top-[86px] rounded-full border border-white/60 bg-black/70 px-3 py-1 text-center text-xs font-semibold">
          Sedang Tidak Tersedia
        </span>
      )}
    </>
  );

  const baseClass =
    "glass relative block h-[415px] w-[278px] overflow-hidden rounded-[40px] outline-none";

  // Fasilitas nonaktif: tampil redup dan tidak bisa diklik
  if (!facility.is_active) {
    return (
      <div aria-disabled="true" title="Sedang Tidak Tersedia" className={`${baseClass} cursor-not-allowed opacity-45`}>
        {content}
      </div>
    );
  }

  return (
    <Link
      href={`/book/${facility.slug}`}
      aria-label={`Book ${facility.name}`}
      className={`facility-card ${baseClass}`}
    >
      {content}
    </Link>
  );
}
