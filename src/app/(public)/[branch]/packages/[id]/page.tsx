import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, MessageCircle, Sparkles, Tag } from 'lucide-react'
import { notFound } from 'next/navigation'
import { SERVER_API_URL, resolveImageUrl } from '@/lib/api'
import { getBranchBrandName, isValidBranch } from '@/lib/branches'
import { getBranchWhatsApp } from '@/lib/home-actions'
import { formatIndonesianCurrencyDisplay } from '@/lib/package-category-copy'

type HotelPackage = {
  id: number
  name: string
  category?: string
  price?: string
  description: string
  included: string[]
  imageUrl: string
  location: string
}

async function getPackage(id: string): Promise<HotelPackage | null> {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/packages/${id}`, {
      next: { revalidate: 300, tags: ['packages'] },
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

async function getWhatsappSettings() {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings?keys=home_whatsapp_number,home_whatsapp_number_padang`, {
      next: { revalidate: 300, tags: ['settings'] },
    })
    if (!res.ok) return {}
    return res.json()
  } catch {
    return {}
  }
}

export async function generateStaticParams() {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/packages`, {
      next: { revalidate: 300, tags: ['packages'] },
    })
    if (!res.ok) return []
    const items = (await res.json()) as HotelPackage[]
    if (!Array.isArray(items)) return []
    return items
      .filter((p) => p && (p.location === 'padang' || p.location === 'painan') && p.id)
      .map((p) => ({ branch: p.location, id: String(p.id) }))
  } catch {
    return []
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string; id: string }>
}): Promise<Metadata> {
  const { branch, id } = await params
  if (!isValidBranch(branch)) return {}
  const item = await getPackage(id)
  if (!item || (item.location && item.location !== branch)) return {}

  const brandFull = getBranchBrandName(branch, 'full')
  const title = `${item.name} | ${brandFull}`
  const description = (item.description || `Detail ${item.name} di ${brandFull}`).slice(0, 158)
  const ogImage = item.imageUrl ? resolveImageUrl(item.imageUrl) : undefined

  return {
    title,
    description,
    alternates: { canonical: `/${branch}/packages/${id}` },
    openGraph: {
      title,
      description,
      type: 'website',
      url: `/${branch}/packages/${id}`,
      ...(ogImage ? { images: [{ url: ogImage, alt: item.name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  }
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ branch: string; id: string }>
}) {
  const { branch: routeBranch, id } = await params
  if (!isValidBranch(routeBranch)) {
    notFound()
  }

  const [item, settings] = await Promise.all([getPackage(id), getWhatsappSettings()])
  if (!item || (item.location && item.location !== routeBranch)) notFound()

  const activeBranch: 'padang' | 'painan' = routeBranch
  const brandFull = getBranchBrandName(activeBranch, 'full')
  const brandShort = getBranchBrandName(activeBranch, 'short')
  const included = Array.isArray(item.included)
    ? item.included.map((entry) => String(entry).trim()).filter(Boolean)
    : []
  const imageUrl = resolveImageUrl(item.imageUrl)
  const formattedPrice = formatIndonesianCurrencyDisplay(item.price)
  const hasPrice = Boolean(formattedPrice)
  const whatsappPhone = getBranchWhatsApp(
    activeBranch,
    activeBranch === 'padang' ? settings.home_whatsapp_number_padang : settings.home_whatsapp_number
  )
  const waText = hasPrice
    ? `Halo ${brandFull}, saya tertarik dengan ${item.name} (${formattedPrice}) dan ingin menanyakan informasi reservasi.`
    : `Halo ${brandFull}, saya ingin menanyakan info lebih lanjut mengenai ${item.name}.`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Offer',
    name: item.name,
    description: item.description,
    ...(item.imageUrl ? { image: imageUrl } : {}),
    seller: {
      '@type': 'Hotel',
      name: brandFull,
    },
  }

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-ink" data-testid="package-editorial-detail">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="h-3 w-full bg-[#DFD9CC]/75 sm:h-4" aria-hidden="true" />

      {/* Editorial Header */}
      <header className="border-b border-[#E2DACB]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs font-medium text-secondary">
            <Link href={`/${activeBranch}`} className="hover:text-primary">{brandShort}</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/${activeBranch}/facilities?tab=packages`} className="hover:text-primary">Paket</Link>
          </nav>
          <h1 className="font-display text-3xl font-semibold leading-tight text-primary sm:text-4xl lg:text-5xl">
            {item.name}
          </h1>
        </div>
      </header>

      {/* Main 12-Column Editorial Detail Layout */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column (7 Cols) */}
          <div className="space-y-10 lg:col-span-7">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#DFD8CA] bg-[#E8F2EC] shadow-[0_14px_38px_rgba(25,55,37,0.08)]">
              {item.imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={item.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#e8f5ee] to-[#d5ebde] text-primary">
                  <Sparkles size={64} strokeWidth={1.3} aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="border-t border-[#DCD5C7] pt-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange">
                Deskripsi Paket
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-primary">
                Tentang {item.name}
              </h2>
              <p
                className="mt-4 whitespace-pre-wrap text-sm leading-7 text-secondary sm:text-[15px] sm:leading-8"
                data-testid="package-detail-description"
              >
                {item.description}
              </p>
            </div>
          </div>

          {/* Right Column (5 Cols, Sticky) */}
          <aside className="lg:col-span-5">
            <div className="space-y-6 lg:sticky lg:top-28">
              <div className="rounded-xl border border-[#DFD8CA] bg-[#FBF9F5] p-6 shadow-[0_12px_32px_rgba(25,55,37,0.06)] sm:p-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-secondary/75">
                  Ringkasan &amp; Reservasi
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-primary">
                  {item.name}
                </h2>

                <div
                  className="mt-5 rounded-lg border border-[#DCD5C7] bg-white p-4 sm:p-5"
                  data-testid="package-detail-price"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-white">
                      <Tag size={18} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-secondary/75">
                        Tarif Paket Resmi
                      </p>
                      <p className="mt-0.5 break-words font-display text-xl font-semibold text-primary sm:text-2xl">
                        {hasPrice ? formattedPrice : 'Hubungi Tim Reservasi'}
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className="mt-5 border-t border-[#E6DFD1] pt-5"
                  data-testid="package-detail-benefits"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-orange">
                    Benefit Paket yang Tersedia
                  </p>
                  {included.length > 0 ? (
                    <ul className="mt-3 space-y-2.5">
                      {included.map((entry, index) => (
                        <li
                          key={`${entry}-${index}`}
                          className="flex items-start gap-2.5 text-xs leading-5 text-ink/90 sm:text-sm"
                        >
                          <CheckCircle2
                            size={16}
                            className="mt-0.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{entry}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs leading-6 text-secondary sm:text-[13px]">
                      Termasuk penggunaan fasilitas paket dan layanan pendampingan dari tim {brandFull}.
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-col gap-3 border-t border-[#E6DFD1] pt-6">
                  <a
                    href={`https://wa.me/${whatsappPhone}?text=${encodeURIComponent(waText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#003d1f]"
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    <span>Reservasi Paket via WhatsApp</span>
                  </a>

                  <Link
                    href={`/${activeBranch}/facilities?tab=packages`}
                    data-testid="back-to-packages-link"
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D4CCBC] bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-primary transition hover:border-primary hover:bg-[#F6F3EC]"
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>Kembali ke Daftar Paket</span>
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}
