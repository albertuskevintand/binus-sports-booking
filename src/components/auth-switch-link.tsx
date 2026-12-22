"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useNextPath } from "@/lib/use-next-path";

type Props = {
  /** Halaman tujuan link: dari Login ke Register, atau sebaliknya */
  to: "/login" | "/register";
  next: string;
  className?: string;
  children: ReactNode;
};

/**
 * Link "Daftar di sini" / "Login di sini" yang tetap membawa halaman tujuan
 * (?next=) walaupun URL halaman sekarang sudah dibersihkan.
 */
export function AuthSwitchLink({ to, next, className, children }: Props) {
  const savedNext = useNextPath(next);
  const href = savedNext ? `${to}?next=${encodeURIComponent(savedNext)}` : to;

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
