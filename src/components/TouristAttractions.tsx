'use client'

import { ArrowUpRight, MapPin } from 'lucide-react'
import { resolveImageUrl } from '@/lib/api'
import { isValidHttpUrl, type AttractionItem } from '@/lib/attractions'
import { getBranchBrandName } from '@/lib/branches'

interface TouristAttractionsProps {
  painan: AttractionItem[]
  padang: AttractionItem[]
  activeBranch?: 'padang' | 'painan'
}

function AttractionCard({ item }: { item: AttractionItem }) {
  const hasMaps = isValidHttpUrl(item.mapsUrl)
  const resolvedPhoto = item.imageUrl?.trim() ? resolveImageUrl(item.imageUrl.trim()) : ''

  const innerContent = (
    <>
      {/* Mobile-only small square thumbnail so touch devices see the photo without hover */}
      <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-primary/10 bg-primary/5 sm:hidden">
        {resolvedPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedPhoto}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-primary/50">
            <MapPin className="size-4" />
          </div>
        )}
      </div>

      {/* Desktop check / pin icon */}
      <span className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-orange group-hover:text-white sm:inline-flex">
        <MapPin className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink transition-colors group-hover:text-primary sm:text-base">
          {item.name}
        </span>
        {hasMaps && (
          <span className="mt-0.5 block text-[11px] font-medium text-secondary/75 transition-colors group-hover:text-orange">
            Buka di Google Maps
          </span>
        )}
      </div>

      {hasMaps && (
        <ArrowUpRight
          className="size-4 shrink-0 text-secondary/50 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange"
          aria-hidden="true"
        />
      )}

      {/* Desktop Hover / Focus Floating Square Photo Preview Card */}
      <div
        aria-hidden="true"
        className="pointer-events-none invisible absolute bottom-[calc(100%+12px)] right-4 z-40 hidden w-44 origin-bottom-right translate-y-2 scale-95 overflow-hidden rounded-xl border border-primary/15 bg-white opacity-0 shadow-[0_18px_40px_rgba(0,40,20,0.22)] transition-all duration-200 ease-out group-hover:visible group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:visible group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100 sm:block"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-cream">
          {resolvedPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolvedPhoto}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-cream to-mint/20 p-4 text-center">
              <div className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
                <MapPin className="size-5" />
              </div>
              <span className="text-[11px] font-medium leading-4 text-secondary">
                Foto destinasi belum tersedia
              </span>
            </div>
          )}

          {/* Bottom gradient label inside square card */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 pb-2.5 pt-7 text-left">
            <p className="line-clamp-1 text-xs font-semibold text-white">{item.name}</p>
            {hasMaps && (
              <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-peach">
                <span>Lihat di Maps</span>
                <ArrowUpRight className="size-3" />
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  )

  const cardClass =
    'group relative flex items-center gap-3.5 rounded-xl border border-primary/10 bg-cream p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:bg-white hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange'

  if (hasMaps) {
    return (
      <a
        href={item.mapsUrl!.trim()}
        target="_blank"
        rel="noopener noreferrer"
        className={`${cardClass} cursor-pointer`}
      >
        {innerContent}
      </a>
    )
  }

  return (
    <div className={cardClass}>
      {innerContent}
    </div>
  )
}

export default function TouristAttractions({
  painan,
  padang,
  activeBranch,
}: TouristAttractionsProps) {
  if (activeBranch) {
    const label = activeBranch === 'padang' ? 'Padang' : 'Painan'
    const items = activeBranch === 'padang' ? padang : painan

    return (
      <section className="border-t border-cream bg-white px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">
              Lokasi Strategis
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-primary sm:text-4xl">
              Area Akomodasi &amp; Destinasi Terdekat
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-secondary">
              Arahkan kursor untuk melihat pratinjau foto destinasi, lalu klik untuk membuka rute di Google Maps.
            </p>
          </div>

          <div className="rounded-2xl border border-primary/10 bg-white p-6 sm:p-8">
            {items.length === 0 ? (
              <p className="rounded-lg border border-primary/10 bg-cream p-5 text-center text-sm text-secondary">
                Informasi area akomodasi {label} akan segera tersedia.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {items.map((item) => (
                  <AttractionCard key={item.name} item={item} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="border-t border-cream bg-white px-5 py-16 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <h2 className="mb-10 text-center font-display text-3xl font-semibold text-primary">
          Area Akomodasi
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
          {(
            [
              { id: 'padang', label: 'Padang', items: padang },
              { id: 'painan', label: 'Painan', items: painan },
            ] as const
          ).map((branch) => (
            <div key={branch.id} className="min-w-0 rounded-xl border border-primary/10 p-5 sm:p-6">
              <h3 className="mb-5 border-b border-primary/10 pb-4 text-center font-display text-2xl font-semibold text-primary">
                {getBranchBrandName(branch.id, 'short')}
              </h3>
              {branch.items.length === 0 ? (
                <p className="rounded-lg border border-primary/10 bg-cream p-5 text-sm text-secondary">
                  Informasi area akomodasi {branch.label} akan segera tersedia.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {branch.items.map((item) => (
                    <AttractionCard key={item.name} item={item} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
