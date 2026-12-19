import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, Calendar, Newspaper } from 'lucide-react'
import NewsShareBar from '@/components/NewsShareBar'
import NewsViewCounter from '@/components/NewsViewCounter'
import { SERVER_API_URL, resolveImageUrl } from '@/lib/api'
import { getBranchBrandName, isValidBranch } from '@/lib/branches'
import {
  formatNewsDate,
  getArticleDisplayDate,
  normalizeNewsContentToHtml,
  stripHtmlTags,
  type NewsArticle,
} from '@/lib/news'

async function getNewsDetail(
  branch: 'padang' | 'painan',
  slug: string
): Promise<{ article: NewsArticle; related: NewsArticle[] } | null> {
  try {
    const res = await fetch(
      `${SERVER_API_URL}/api/news/${encodeURIComponent(slug)}?location=${branch}`,
      { next: { revalidate: 300, tags: ['news', `news-${branch}`] } }
    )
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export async function generateStaticParams() {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/news`, {
      next: { revalidate: 300, tags: ['news'] },
    })
    if (!res.ok) return []
    const items = (await res.json()) as NewsArticle[]
    if (!Array.isArray(items)) return []
    return items
      .filter((a) => a && (a.location === 'padang' || a.location === 'painan') && a.slug)
      .map((a) => ({ branch: a.location, slug: a.slug }))
  } catch {
    return []
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string; slug: string }>
}): Promise<Metadata> {
  const { branch, slug } = await params
  if (!isValidBranch(branch)) return {}
  const data = await getNewsDetail(branch, slug)
  if (!data?.article) return {}

  const { article } = data
  const brandFull = getBranchBrandName(branch, 'full')
  const title = `${article.title} | ${brandFull}`
  const description = (article.excerpt || stripHtmlTags(article.content) || article.title).slice(0, 158)
  const ogImage = article.imageUrl ? resolveImageUrl(article.imageUrl) : undefined

  return {
    title,
    description,
    alternates: { canonical: `/${branch}/berita/${article.slug}` },
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt || article.publishedAt,
      authors: [article.author || `Tim ${brandFull}`],
      url: `/${branch}/berita/${article.slug}`,
      ...(ogImage ? { images: [{ url: ogImage, alt: article.title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  }
}

export default async function BranchNewsDetailPage({
  params,
}: {
  params: Promise<{ branch: string; slug: string }>
}) {
  const { branch, slug } = await params
  if (!isValidBranch(branch)) {
    notFound()
  }

  const data = await getNewsDetail(branch, slug)
  if (!data?.article) {
    notFound()
  }

  const { article, related } = data
  const brandFull = getBranchBrandName(branch, 'full')
  const htmlContent = normalizeNewsContentToHtml(article.content)
  const displayDate = getArticleDisplayDate(article)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.excerpt || stripHtmlTags(article.content).slice(0, 160),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    author: { '@type': 'Organization', name: brandFull },
    publisher: { '@type': 'Organization', name: brandFull },
    ...(article.imageUrl ? { image: [resolveImageUrl(article.imageUrl)] } : {}),
  }

  return (
    <article className="bg-cream text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Editorial Article Header */}
      <header className="border-b border-primary/15 bg-white px-5 pb-12 pt-14 sm:px-8 lg:pt-18">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <Link
              href={`/${branch}/berita`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition-colors hover:text-orange"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Kembali</span>
            </Link>
          </div>

          <h1 className="font-display text-3xl font-semibold leading-[1.15] tracking-tight text-primary sm:text-5xl">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="mt-5 max-w-3xl text-base leading-8 text-secondary sm:text-lg">
              {article.excerpt}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-primary/10 pt-5 text-xs text-secondary">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <time
                dateTime={displayDate}
                className="inline-flex items-center gap-1.5 font-medium text-secondary tabular-nums"
              >
                <Calendar className="size-3.5 text-primary/70" aria-hidden="true" />
                <span>{formatNewsDate(displayDate)}</span>
              </time>
              <NewsViewCounter
                branch={branch}
                slug={article.slug}
                initialViews={typeof article.views === 'number' ? article.views : 0}
              />
            </div>
            <NewsShareBar title={article.title} />
          </div>
        </div>
      </header>

      {/* Cover Image */}
      {article.imageUrl && (
        <div className="mx-auto -mt-1 max-w-4xl px-5 pt-10 sm:px-8">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-primary/10 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveImageUrl(article.imageUrl)}
              alt={article.title}
              width={1200}
              height={675}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Optimal-Measure Reading Body */}
      <div className="mx-auto max-w-[68ch] px-5 py-12 sm:px-8 lg:py-16">
        <div
          className="news-prose"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />

        <div className="mt-12 flex items-center justify-end border-t border-primary/15 pt-8">
          <NewsShareBar title={article.title} />
        </div>
      </div>

      {/* Related Branch News */}
      {related.length > 0 && (
        <section className="border-t border-primary/15 bg-white px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="flex items-end justify-between border-b border-primary/10 pb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange">
                  Baca Juga
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-primary sm:text-3xl">
                  Berita Lainnya dari {brandFull}
                </h2>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {related.map((item) => (
                <article key={item.id} className="group flex flex-col">
                  <Link href={`/${branch}/berita/${item.slug}`} className="flex flex-1 flex-col">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-cream">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveImageUrl(item.imageUrl)}
                          alt={item.title}
                          width={600}
                          height={450}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-primary/5 text-primary/35">
                          <Newspaper className="size-8" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-secondary tabular-nums">
                        {formatNewsDate(getArticleDisplayDate(item))}
                      </p>
                      <h3 className="mt-2 line-clamp-2 font-display text-lg font-semibold leading-snug text-ink transition-colors group-hover:text-primary">
                        {item.title}
                      </h3>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary group-hover:text-orange">
                        <span>Baca</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  )
}
