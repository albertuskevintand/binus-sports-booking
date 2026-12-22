import { startTransition, type FormEvent } from "react";

/**
 * Mengirim form ke server action TANPA mengosongkan isian form.
 * (Jika memakai <form action={...}>, React otomatis mereset isian setelah dikirim,
 * padahal PRD meminta isian tetap ada saat terjadi error.)
 */
export function submitWithoutReset(dispatch: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  };
}
