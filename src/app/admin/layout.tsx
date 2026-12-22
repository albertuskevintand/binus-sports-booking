import type { Metadata } from "next";
import { DbNotConnected } from "@/components/db-not-connected";
import { PageTitle } from "@/components/page-title";
import { getSession } from "@/lib/auth";
import { AdminTabs } from "./admin-tabs";

export const metadata: Metadata = { title: "Admin Panel" };

// Panel Admin: hanya role admin.
// Pengecekan akses (requireAdmin) ada di setiap halaman admin, supaya pesannya bisa berbeda:
// - halaman admin biasa: "Akses ditolak, halaman tersebut hanya untuk admin"
// - halaman Laporan (Proses 5): "Akses ditolak, hanya admin yang dapat membuat laporan"
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session.configured) {
    return (
      <main className="mx-auto w-full max-w-[1240px] px-5 pb-20 pt-28 lg:pt-[150px]">
        <PageTitle first="ADMIN" second="PANEL" />
        <div className="mt-10">
          <DbNotConnected />
        </div>
      </main>
    );
  }

  // Bukan admin: judul & tab tidak ditampilkan, halaman di bawah ini yang mengalihkan user keluar
  if (session.profile?.role !== "admin") return children;

  return (
    <main className="print-area mx-auto w-full max-w-[1240px] px-5 pb-20 pt-28 lg:pt-[150px]">
      <div className="no-print">
        <PageTitle first="ADMIN" second="PANEL" />
        <AdminTabs />
      </div>
      {children}
    </main>
  );
}
