"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/actions/auth";

type NavItem = {
  href: string;
  label: string;
  isActive: (pathname: string) => boolean;
};

type NavLinksProps = {
  loggedIn: boolean;
  isAdmin: boolean;
};

export function NavLinks({ loggedIn, isAdmin }: NavLinksProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const items: NavItem[] = [
    { href: "/", label: "HOME", isActive: (p) => p === "/" },
    { href: "/book", label: "BOOK FACILITY", isActive: (p) => p.startsWith("/book") },
    { href: "/history", label: "BOOKING HISTORY", isActive: (p) => p.startsWith("/history") },
  ];
  if (isAdmin) {
    items.push({ href: "/admin", label: "ADMIN", isActive: (p) => p.startsWith("/admin") });
  }
  const loginActive = pathname.startsWith("/login") || pathname.startsWith("/register");
  const closeMenu = () => setMenuOpen(false);

  // Menu halaman aktif ditulis bold (sesuai Figma)
  const desktopLink = (active: boolean) =>
    `transition-opacity hover:opacity-100 ${active ? "font-bold" : "font-medium opacity-90"}`;
  const mobileLink = (active: boolean) =>
    `block w-full rounded-xl px-4 py-3 text-left hover:bg-white/10 ${active ? "font-bold" : "font-medium"}`;

  return (
    <header className="no-print absolute inset-x-0 top-0 z-40">
      <div className="flex items-center justify-between px-5 pt-5 sm:px-8 lg:pl-[45px] lg:pr-[68px] lg:pt-[31px]">
        <Link href="/" onClick={closeMenu} className="shrink-0">
          <Image
            src="/images/logo-binus-white.png"
            alt="BINUS University"
            width={103}
            height={61}
            loading="eager"
            className="h-[46px] w-auto lg:h-[61px]"
          />
        </Link>

        {/* Menu desktop (>= 1024px) */}
        <nav aria-label="Menu utama" className="hidden lg:block">
          <ul className="flex items-center gap-10 text-[15px]">
            {items.map((item) => {
              const active = item.isActive(pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={desktopLink(active)}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              {loggedIn ? (
                <form action={logout}>
                  <button type="submit" className={`cursor-pointer ${desktopLink(false)}`}>
                    LOGOUT
                  </button>
                </form>
              ) : (
                <Link
                  href="/login"
                  aria-current={loginActive ? "page" : undefined}
                  className={desktopLink(loginActive)}
                >
                  LOGIN
                </Link>
              )}
            </li>
          </ul>
        </nav>

        {/* Tombol MENU untuk layar kecil (< 1024px) */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          className="btn-pill h-9 px-5 text-[13px] font-semibold tracking-[0.15em] lg:hidden"
        >
          {menuOpen ? "CLOSE" : "MENU"}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Menu utama"
          className="glass mx-5 mt-3 rounded-2xl p-2 sm:mx-8 lg:hidden"
        >
          <ul className="flex flex-col text-[15px]">
            {items.map((item) => {
              const active = item.isActive(pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeMenu}
                    aria-current={active ? "page" : undefined}
                    className={mobileLink(active)}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              {loggedIn ? (
                <form action={logout}>
                  <button type="submit" className={`cursor-pointer ${mobileLink(false)}`}>
                    LOGOUT
                  </button>
                </form>
              ) : (
                <Link href="/login" onClick={closeMenu} className={mobileLink(loginActive)}>
                  LOGIN
                </Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
