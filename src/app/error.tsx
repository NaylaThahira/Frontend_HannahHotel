'use client'

import Link from 'next/link'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-cream px-5 py-20 text-center text-ink">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange">Terjadi Gangguan</p>
      <h1 className="mt-3 font-display text-3xl font-bold text-primary sm:text-4xl">
        Maaf, Halaman Gagal Dimuat
      </h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-secondary">
        Terjadi kendala sementara saat memuat halaman. Silakan coba muat ulang atau kembali ke beranda.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-[#003d1f]"
        >
          Coba Lagi
        </button>
        <Link
          href="/"
          className="rounded-lg border border-primary/25 bg-white px-5 py-3 text-sm font-semibold text-primary transition hover:bg-primary/5"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  )
}
