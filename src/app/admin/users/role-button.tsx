"use client";

import { useTransition } from "react";
import { setUserRole } from "@/app/actions/admin";
import { showToast } from "@/components/toaster";
import type { UserRole } from "@/lib/types";

type Props = {
  userId: string;
  role: UserRole;
  isSelf: boolean;
};

/** Tombol "Jadikan Admin" / "Jadikan User" (admin tidak bisa mengubah dirinya sendiri) */
export function RoleButton({ userId, role, isSelf }: Props) {
  const [pending, startTransition] = useTransition();
  const nextRole: UserRole = role === "admin" ? "user" : "admin";
  const label = role === "admin" ? "Jadikan User" : "Jadikan Admin";

  if (isSelf) {
    return (
      <span title="Admin tidak bisa mengubah role dirinya sendiri" className="inline-flex">
        <button type="button" disabled className="btn-pill h-8 px-4 text-xs font-medium">
          {label}
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setUserRole(userId, nextRole);
          showToast(result.message, result.ok ? "success" : "error", result.detail);
        })
      }
      className="btn-pill h-8 px-4 text-xs font-medium"
    >
      {pending ? "Memproses..." : label}
    </button>
  );
}
