import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-cream px-5 py-20 text-center text-ink">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange">Error 404</p>
      <h1 className="mt-3 font-display text-4xl font-bold text-primary sm:text-5xl">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-secondary sm:text-base">
        Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan. Silakan pilih salah satu cabang Hannah Group di bawah ini.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-[#003d1f]"
        >
          Portal Utama
        </Link>
        <Link
          href="/padang"
          className="rounded-lg border border-primary/25 bg-white px-5 py-3 text-sm font-semibold text-primary transition hover:bg-primary/5"
        >
          Cabang Padang
        </Link>
        <Link
          href="/painan"
          className="rounded-lg border border-primary/25 bg-white px-5 py-3 text-sm font-semibold text-primary transition hover:bg-primary/5"
        >
          Cabang Painan
        </Link>
      </div>
    </div>
  )
}
