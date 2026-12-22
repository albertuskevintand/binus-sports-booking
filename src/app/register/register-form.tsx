"use client";

import { useActionState } from "react";
import { register } from "@/app/actions/auth";
import { USER_TYPES } from "@/lib/constants";
import { submitWithoutReset } from "@/lib/form";
import { initialFormState } from "@/lib/types";
import { useNextPath } from "@/lib/use-next-path";

type Props = {
  next: string;
  allowedDomains: string[];
};

const labelClass = "block text-[15px] font-medium";
const inputClass = "field mt-2 h-[46px] rounded-[14px] px-4 text-[15px]";

// Form daftar akun. Isian tidak hilang jika terjadi error (lihat submitWithoutReset).
export function RegisterForm({ next, allowedDomains }: Props) {
  const [state, formAction, pending] = useActionState(register, initialFormState);
  const nextPath = useNextPath(next);
  const emailHint =
    allowedDomains.length > 0
      ? `Gunakan email ${allowedDomains.map((d) => "@" + d).join(" / ")}`
      : "Gunakan email aktif Anda";

  if (state.status === "success") {
    return (
      <div className="glass mt-10 w-full max-w-[715px] rounded-[30px] px-6 py-10 text-center sm:px-[80px]">
        <p role="status" className="alert alert-success text-base">
          {state.message}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submitWithoutReset(formAction)}
      noValidate
      className="glass mt-10 w-full max-w-[715px] rounded-[30px] px-6 pb-10 pt-8 sm:px-[60px] lg:mt-[44px]"
    >
      <input type="hidden" name="next" value={nextPath} />

      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="full_name" className={labelClass}>Full Name</label>
          <input id="full_name" name="full_name" autoComplete="name" maxLength={100} className={inputClass} />
        </div>

        <div>
          <label htmlFor="binusian_id" className={labelClass}>BINUSIAN ID / NIM</label>
          <input id="binusian_id" name="binusian_id" autoComplete="off" maxLength={30} className={inputClass} />
        </div>

        <div>
          <label htmlFor="user_type" className={labelClass}>Status</label>
          <select id="user_type" name="user_type" defaultValue="" className={inputClass}>
            <option value="">-</option>
            {USER_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="reg_email" className={labelClass}>Email</label>
          <input
            id="reg_email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            aria-describedby="email_hint"
            className={inputClass}
          />
          <p id="email_hint" className="mt-1.5 text-xs text-white/60">{emailHint}</p>
        </div>

        <div>
          <label htmlFor="reg_password" className={labelClass}>Password</label>
          <input
            id="reg_password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-describedby="password_hint"
            className={inputClass}
          />
          <p id="password_hint" className="mt-1.5 text-xs text-white/60">Minimal 8 karakter</p>
        </div>

        <div>
          <label htmlFor="confirm_password" className={labelClass}>Ulangi Password</label>
          <input
            id="confirm_password"
            name="confirm_password"
            type="password"
            autoComplete="new-password"
            className={inputClass}
          />
        </div>
      </div>

      {state.status === "error" && (
        <p key={state.attempt} role="alert" className="alert alert-error mt-6 text-center">
          {state.message}
        </p>
      )}

      <div className="mt-8 flex justify-center">
        <button
          type="submit"
          disabled={pending}
          className="btn-pill h-[52px] w-[171px] text-[18px] font-medium"
        >
          {pending ? "Memproses..." : "Register"}
        </button>
      </div>
    </form>
  );
}
