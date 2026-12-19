import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Newspaper } from 'lucide-react'
import { resolveImageUrl } from '@/lib/api'
import { getBranchBrandName, type BranchId } from '@/lib/branches'
import { formatNewsDate, getArticleDisplayDate, type NewsArticle } from '@/lib/news'

interface LatestNewsProps {
  articles: NewsArticle[]
  branch: BranchId
}

export default function LatestNews({ articles, branch }: LatestNewsProps) {
  const brandName = getBranchBrandName(branch, 'short')
  const cityLabel = branch === 'padang' ? 'Padang' : 'Painan'
  const lead = articles[0]
  const secondary = articles.slice(1, 4)

  return (
    <section
      id="berita"
      aria-labelledby="latest-news-heading"
      className="border-t border-primary/10 bg-white px-5 py-20 sm:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-6xl">
        {/* Editorial Section Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-primary/15 pb-8 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange">
              Jurnal &amp; Pembaruan
            </p>
            <h2
              id="latest-news-heading"
              className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-primary sm:text-4xl lg:text-[2.65rem]"
            >
              Berita Terbaru {brandName}
            </h2>
          </div>

          <Link
            href={`/${branch}/berita`}
            className="group inline-flex items-center gap-2 self-start text-sm font-bold tracking-wide text-primary transition-colors hover:text-orange sm:self-end"
          >
            <span>Lihat Semua Berita</span>
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        {/* Empty State */}
        {!lead ? (
          <div className="mt-10 rounded-2xl border border-primary/10 bg-cream px-7 py-10">
            <div className="flex items-start gap-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Newspaper className="size-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-primary">
                  Belum Ada Berita Dipublikasikan
                </h3>
                <p className="mt-1.5 max-w-xl text-sm leading-6 text-secondary">
                  Kabar kegiatan, promo spesial, serta informasi terbaru dari {brandName} akan segera hadir di sini.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Asymmetric 1 + 3 Editorial Layout */
          <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Lead Story (7 columns) */}
            <article className="group lg:col-span-7">
              <Link href={`/${branch}/berita/${lead.slug}`} className="block">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-cream">
                  {lead.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveImageUrl(lead.imageUrl)}
                      alt={lead.title}
                      width={800}
                      height={500}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/5 to-mint/20 text-primary/40">
                      <Newspaper className="size-12" strokeWidth={1.5} />
                    </div>
                  )}
                </div>

                <div className="mt-6">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <time
                      dateTime={getArticleDisplayDate(lead)}
                      className="font-medium text-secondary tabular-nums"
                    >
                      {formatNewsDate(getArticleDisplayDate(lead))}
                    </time>
                  </div>

                  <h3 className="mt-3 font-display text-2xl font-semibold leading-snug text-ink transition-colors duration-200 group-hover:text-primary sm:text-3xl">
                    {lead.title}
                  </h3>

                  {lead.excerpt && (
                    <p className="mt-3.5 line-clamp-3 text-sm leading-7 text-secondary sm:text-base">
                      {lead.excerpt}
                    </p>
                  )}

                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary transition-colors group-hover:text-orange">
                    <span>Baca Selengkapnya</span>
                    <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </article>

            {/* Secondary Curated Editorial List (5 columns) */}
            <div className="flex flex-col justify-between lg:col-span-5 lg:border-l lg:border-primary/10 lg:pl-10">
              {secondary.length === 0 ? (
                <div className="flex h-full flex-col justify-center rounded-xl border border-primary/10 bg-cream/70 p-7">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange">
                    Arsip Redaksi
                  </p>
                  <p className="mt-2 font-display text-xl font-semibold text-primary">
                    Ikuti Kabar Terbaru {brandName}
                  </p>
                  <p className="mt-2.5 text-sm leading-6 text-secondary">
                    Temukan pengumuman acara, promo musiman, dan rekomendasi wisata sekitar {cityLabel} di kanal berita resmi kami.
                  </p>
                  <Link
                    href={`/${branch}/berita`}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-orange"
                  >
                    <span>Buka Indeks Berita</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-primary/10">
                  {secondary.map((item) => (
                    <article key={item.id} className="group py-6 first:pt-0 last:pb-0">
                      <Link
                        href={`/${branch}/berita/${item.slug}`}
                        className="flex items-start gap-4"
                      >
                        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-cream sm:size-24">
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveImageUrl(item.imageUrl)}
                              alt={item.title}
                              width={96}
                              height={96}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-primary/5 text-primary/35">
                              <Newspaper className="size-6" strokeWidth={1.5} />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs">
                            <time
                              dateTime={getArticleDisplayDate(item)}
                              className="font-medium text-secondary tabular-nums"
                            >
                              {formatNewsDate(getArticleDisplayDate(item))}
                            </time>
                          </div>
                          <h3 className="mt-2 line-clamp-2 font-display text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-primary">
                            {item.title}
                          </h3>
                          {item.excerpt && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-secondary">
                              {item.excerpt}
                            </p>
                          )}
                        </div>
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
