import Link from 'next/link'
import { ArrowUpRight, Newspaper } from 'lucide-react'
import { resolveImageUrl } from '@/lib/api'
import { getBranchBrandName, type BranchId } from '@/lib/branches'
import { formatNewsDate, getArticleDisplayDate, type NewsArticle } from '@/lib/news'

interface NewsListingProps {
  articles: NewsArticle[]
  branch: BranchId
  subtitle: string
}

export default function NewsListing({ articles, branch, subtitle }: NewsListingProps) {
  const brandFull = getBranchBrandName(branch, 'full')
  const lead = articles[0]
  const rest = articles.slice(1)

  return (
    <div className="bg-cream text-ink">
      {/* 1. Editorial Masthead */}
      <section className="border-b border-primary/15 bg-white px-5 pb-12 pt-16 sm:px-8 lg:pt-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="font-display text-4xl font-semibold leading-[1.12] tracking-tight text-primary sm:text-5xl lg:text-[3.5rem]">
                Berita {brandFull}
              </h1>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm leading-7 text-secondary sm:text-base">{subtitle}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Editorial Stories Body */}
      <section className="px-5 py-16 sm:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl">
          {!lead ? (
            <div className="rounded-2xl border border-primary/10 bg-white px-8 py-16 text-center">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Newspaper className="size-7" strokeWidth={1.6} />
              </div>
              <h2 className="mt-5 font-display text-2xl font-semibold text-primary">
                Belum Ada Berita Dipublikasikan
              </h2>
              <p className="mx-auto mt-2.5 max-w-md text-sm leading-6 text-secondary">
                Informasi, acara, dan promo terbaru dari {brandFull} akan ditampilkan di sini segera setelah dipublikasikan.
              </p>
            </div>
          ) : (
            <div className="space-y-16">
              {/* Asymmetric 12-Column Lead Story */}
              <article className="group border-b border-primary/15 pb-16">
                <Link
                  href={`/${branch}/berita/${lead.slug}`}
                  className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-white lg:col-span-7">
                    {lead.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveImageUrl(lead.imageUrl)}
                        alt={lead.title}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/5 to-mint/20 text-primary/40">
                        <Newspaper className="size-14" strokeWidth={1.4} />
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <time
                        dateTime={getArticleDisplayDate(lead)}
                        className="font-medium text-secondary tabular-nums"
                      >
                        {formatNewsDate(getArticleDisplayDate(lead))}
                      </time>
                    </div>

                    <h2 className="mt-3.5 font-display text-3xl font-semibold leading-tight text-ink transition-colors duration-200 group-hover:text-primary sm:text-4xl">
                      {lead.title}
                    </h2>

                    {lead.excerpt && (
                      <p className="mt-4 text-sm leading-7 text-secondary sm:text-base">
                        {lead.excerpt}
                      </p>
                    )}

                    <div className="mt-6 flex items-center justify-end border-t border-primary/10 pt-5">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors group-hover:text-orange">
                        <span>Baca Artikel</span>
                        <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </article>

              {/* Curated Multi-Column Editorial Grid */}
              {rest.length > 0 && (
                <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((item) => (
                    <article key={item.id} className="group flex flex-col">
                      <Link href={`/${branch}/berita/${item.slug}`} className="flex flex-1 flex-col">
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveImageUrl(item.imageUrl)}
                              alt={item.title}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/5 to-mint/15 text-primary/35">
                              <Newspaper className="size-10" strokeWidth={1.5} />
                            </div>
                          )}
                        </div>

                        <div className="mt-5 flex flex-1 flex-col">
                          <div className="flex items-center gap-2 text-xs">
                            <time
                              dateTime={getArticleDisplayDate(item)}
                              className="font-medium text-secondary tabular-nums"
                            >
                              {formatNewsDate(getArticleDisplayDate(item))}
                            </time>
                          </div>

                          <h3 className="mt-2.5 font-display text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-primary">
                            {item.title}
                          </h3>

                          {item.excerpt && (
                            <p className="mt-2.5 line-clamp-3 text-sm leading-6 text-secondary">
                              {item.excerpt}
                            </p>
                          )}

                          <div className="mt-auto pt-5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary transition-colors group-hover:text-orange">
                              <span>Selengkapnya</span>
                              <ArrowUpRight className="size-3.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
