"use client";

import { useSyncExternalStore } from "react";
import type { NoticeType } from "@/lib/notices";

// Notifikasi kecil di bagian atas layar (misal "Booking berhasil dibatalkan").
// Panggil showToast("pesan", "success") dari komponen client mana saja.

type Toast = {
  id: number;
  type: NoticeType;
  message: string;
  detail?: string;
};

const TOAST_COLORS: Record<NoticeType, string> = {
  success: "#7ED48F",
  error: "#F28B82",
  info: "#7FB2E5",
};

const EMPTY: Toast[] = [];
let toasts: Toast[] = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissToast(id: number) {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

export function showToast(message: string, type: NoticeType = "info", detail?: string) {
  const id = nextId++;
  toasts = [...toasts, { id, type, message, detail }].slice(-4);
  emit();
  window.setTimeout(() => dismissToast(id), 6000);
}

export function Toaster() {
  const items = useSyncExternalStore(
    subscribe,
    () => toasts,
    () => EMPTY,
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print pointer-events-none fixed inset-x-0 top-24 z-[60] flex flex-col items-center gap-2 px-4 lg:top-28"
    >
      {items.map((toast) => (
        <div
          key={toast.id}
          className="toast-in glass pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-sm shadow-2xl shadow-black/50"
          style={{ borderColor: TOAST_COLORS[toast.type] }}
        >
          <span
            aria-hidden
            className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: TOAST_COLORS[toast.type] }}
          />
          <div className="flex-1">
            <p className="font-semibold">{toast.message}</p>
            {toast.detail && <p className="mt-0.5 text-white/75">{toast.detail}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Tutup notifikasi"
            className="-mr-1 rounded-full px-2 text-lg leading-none text-white/70 hover:text-white"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
