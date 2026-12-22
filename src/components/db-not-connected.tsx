/** Ditampilkan jika .env.local belum diisi (Supabase belum terhubung) */
export function DbNotConnected({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="alert"
      className={`glass mx-auto max-w-xl rounded-[28px] text-center ${compact ? "p-5" : "p-8"}`}
    >
      <h2 className="text-lg font-bold sm:text-xl">Database belum terhubung</h2>
      <p className="mt-3 text-sm leading-relaxed text-white/75">
        Isi file <code className="rounded bg-white/10 px-1">.env.local</code> dengan{" "}
        <code className="rounded bg-white/10 px-1">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
        <code className="rounded bg-white/10 px-1">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>{" "}
        dari project Supabase, lalu jalankan ulang <code className="rounded bg-white/10 px-1">npm run dev</code>.
        Langkah lengkapnya ada di README.md.
      </p>
    </div>
  );
}
