"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { submitWithoutReset } from "@/lib/form";
import { initialFormState } from "@/lib/types";
import { useNextPath } from "@/lib/use-next-path";

// Proses 1: User Login - kartu kaca berisi Email, Password, dan tombol Login
export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(login, initialFormState);
  const nextPath = useNextPath(next);

  return (
    <form
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      className="glass mt-10 w-full max-w-[715px] rounded-[30px] px-6 pb-10 pt-8 sm:px-[100px] lg:mt-[48px]"
    >
      <input type="hidden" name="next" value={nextPath} />

      <label htmlFor="email" className="block text-center text-[18px] font-medium sm:text-[20px]">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        className="field mt-3 h-[52px] rounded-[18px] px-5 text-base sm:h-[62px] sm:rounded-[20px]"
      />

      <label
        htmlFor="password"
        className="mt-6 block text-center text-[18px] font-medium sm:text-[20px]"
      >
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        className="field mt-3 h-[52px] rounded-[18px] px-5 text-base sm:h-[62px] sm:rounded-[20px]"
      />

      {state.status === "error" && (
        <p key={state.attempt} role="alert" className="alert alert-error mt-6 text-center">
          {state.message}
        </p>
      )}

      <div className="mt-8 flex justify-center">
        <button
          type="submit"
          disabled={pending}
          className="btn-pill h-[52px] w-[171px] text-[18px] font-medium sm:h-[62px] sm:text-[20px]"
        >
          {pending ? "Memproses..." : "Login"}
        </button>
      </div>
    </form>
  );
}
