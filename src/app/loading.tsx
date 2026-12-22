// Ditampilkan sementara saat halaman sedang memuat data
export default function Loading() {
  return (
    <main className="flex min-h-dvh items-center justify-center" aria-busy="true">
      <div className="flex flex-col items-center gap-4 text-white/80">
        <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
        <p className="text-sm tracking-[0.2em]">MEMUAT...</p>
      </div>
    </main>
  );
}
