import { STATUS_COLORS } from "@/lib/constants";
import type { DisplayStatus } from "@/lib/types";

/** Teks status booking berwarna: Aktif hijau, Selesai biru, Dibatalkan abu */
export function StatusText({
  status,
  className = "",
}: {
  status: DisplayStatus;
  className?: string;
}) {
  return (
    <span className={`font-medium ${className}`} style={{ color: STATUS_COLORS[status] }}>
      {status}
    </span>
  );
}
