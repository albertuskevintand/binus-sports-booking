"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Jadwal & Booking" },
  { href: "/admin/facilities", label: "Fasilitas" },
  { href: "/admin/reports", label: "Laporan" },
  { href: "/admin/users", label: "User" },
];

export function AdminTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu admin" className="mt-6 flex justify-center">
      {/* Di HP tab disusun 2 x 2 supaya semuanya terlihat tanpa digeser */}
      <ul className="glass grid w-full max-w-[360px] grid-cols-2 gap-1 rounded-[24px] p-1 text-[13px] sm:flex sm:w-auto sm:max-w-full sm:rounded-full sm:text-sm">
        {TABS.map((tab) => {
          const active = tab.href === "/admin" ? pathname === "/admin" : pathname.startsWith(tab.href);
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-4 py-2 text-center transition-colors sm:px-5 ${
                  active ? "bg-white font-bold text-black" : "font-medium hover:bg-white/10"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
