"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ModalProps = {
  onClose: () => void;
  /** id elemen judul modal (untuk pembaca layar) */
  labelledBy?: string;
  /** "center" = di tengah layar, "upper" = agak ke atas (seperti desain konfirmasi cancel) */
  position?: "center" | "upper";
  children: ReactNode;
};

/**
 * Modal memakai elemen <dialog> bawaan browser.
 * Latar halaman di-blur gelap; tutup dengan tombol Esc atau klik di luar kartu.
 * Cara pakai: render komponen ini hanya saat modal terbuka.
 */
export function Modal({ onClose, labelledBy, position = "center", children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Klik dianggap "di luar kartu" hanya jika ditekan DAN dilepas di area latar
  const pressedOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const isBackdrop = (target: EventTarget, current: EventTarget) =>
    target === current || (target as HTMLElement).dataset?.backdrop === "true";

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pressedOnBackdrop.current = isBackdrop(event.target, event.currentTarget);
      }}
      onClick={(event) => {
        if (pressedOnBackdrop.current && isBackdrop(event.target, event.currentTarget)) {
          onClose();
        }
      }}
    >
      <div
        data-backdrop="true"
        className={`flex min-h-full justify-center px-4 py-10 ${
          position === "upper" ? "items-start pt-[max(2.5rem,26vh)]" : "items-center"
        }`}
      >
        {children}
      </div>
    </dialog>
  );
}
