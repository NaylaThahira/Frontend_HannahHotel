import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, MapPin } from 'lucide-react'
import { getBranchBrandName, type HotelBranch } from '@/lib/branches'
import { getHotelBranches } from '@/lib/branch-server'
import { SERVER_API_URL, resolveImageUrl } from '@/lib/api'

async function getBranchRooms(location: 'padang' | 'painan') {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/rooms?location=${location}`, {
      next: { revalidate: 300, tags: ['rooms'] },
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

type RoomCard = {
  id: number
  name: string
  location?: string
  price?: string
  description?: string
  imageUrl?: string
  isFeatured?: boolean
  note?: string
}

export default async function FeaturedRooms({
  branches: initialBranches,
  activeBranch,
  initialRooms,
}: {
  branches?: HotelBranch[]
  activeBranch?: 'padang' | 'painan'
  initialRooms?: RoomCard[]
}) {
  const branches = initialBranches ?? (await getHotelBranches())

  if (activeBranch) {
    const branchInfo = branches.find((b) => b.id === activeBranch)
    const rooms: RoomCard[] = initialRooms ?? (await getBranchRooms(activeBranch))
    const featuredOnly = rooms.filter((r) => r.isFeatured)
    const featuredRooms = (featuredOnly.length > 0 ? featuredOnly : rooms).slice(0, 2)
    const branchLabel = activeBranch === 'padang' ? 'Padang' : 'Painan'
    const brandFull = getBranchBrandName(activeBranch, 'full')
    const brandShort = getBranchBrandName(activeBranch, 'short')

    return (
      <section id="rooms" className="scroll-mt-20 bg-cream px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">
              {brandFull}
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-primary sm:text-5xl">
              Pilihan Kamar {branchLabel}
            </h2>
            <span className="mx-auto mt-5 block h-1 w-24 bg-orange" />
            {branchInfo?.description && (
              <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-secondary">
                {branchInfo.description}
              </p>
            )}
            {branchInfo?.location && (
              <p className="mt-3 inline-flex items-center justify-center gap-2 text-sm font-semibold text-primary">
                <MapPin size={16} className="shrink-0 text-orange" aria-hidden="true" />
                <span>{branchInfo.location}</span>
              </p>
            )}
          </div>

          {featuredRooms.length === 0 ? (
            <div className="mt-12 rounded-xl border border-primary/10 bg-white p-10 text-center text-secondary shadow-sm">
              Katalog kamar untuk wilayah {branchLabel} akan segera tersedia.
            </div>
          ) : (
            <div className="mx-auto mt-10 grid max-w-4xl gap-5 sm:grid-cols-2 sm:gap-6">
              {featuredRooms.map((room, index) => (
                <article
                  key={room.id}
                  className="group relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-primary/10 bg-white p-2 shadow-[0_4px_18px_rgba(0,40,20,0.05)] transition duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-[0_12px_30px_rgba(0,40,20,0.10)]"
                >
                  <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-primary/5">
                    {room.imageUrl ? (
                      <Image
                        src={resolveImageUrl(room.imageUrl)}
                        alt={room.name}
                        fill
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 440px"
                        loading={index < 2 ? 'eager' : 'lazy'}
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gray-200 text-gray-500">
                        {brandShort}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col px-4 pt-4 pb-3 sm:px-5 sm:pb-4">
                    <h3 className="font-display text-xl leading-tight font-semibold text-primary sm:text-2xl">
                      {room.name}
                    </h3>
                    {room.note && (
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-secondary/70">
                        {room.note}
                      </p>
                    )}
                    {room.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-secondary">{room.description}</p>}
                    <div className="flex-1" />
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-3">
                      {room.price && (
                        <p className="text-base font-bold text-primary">
                          {room.price} <span className="text-xs font-normal text-secondary">/ malam</span>
                        </p>
                      )}
                      <Link
                        href={`/${activeBranch}/rooms/${room.id}`}
                        prefetch={false}
                        className="ml-auto inline-flex items-center gap-2 py-2 text-sm font-semibold text-primary transition-colors hover:text-[#003d20] hover:underline after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline-2 focus-visible:after:outline-orange"
                      >
                        Lihat Detail
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-12 text-center">
            <Link
              href={`/${activeBranch}/rooms`}
              prefetch={false}
              className="group inline-flex items-center gap-2 text-sm font-bold tracking-wide text-primary transition-colors hover:text-orange"
            >
              <span>Lihat Semua Kamar {branchLabel}</span>
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="rooms" className="scroll-mt-20 bg-cream px-5 py-20 sm:px-8 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">Temukan Cabang Pilihan Anda</p>
          <h2 className="mt-3 font-display text-4xl font-semibold text-primary sm:text-5xl">Informasi Cabang Hotel</h2>
          <span className="mx-auto mt-5 block h-1 w-24 bg-orange" />
        </div>
        <div className="mt-12 grid gap-7 md:grid-cols-2">
          {branches.map((branch) => (
            <article
              key={branch.id}
              className="group flex flex-col overflow-hidden rounded-lg border border-[#e5e2e1] bg-cream shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-64 overflow-hidden bg-mint/20">
                {branch.imageUrl ? (
                  <Image
                    src={resolveImageUrl(branch.imageUrl)}
                    alt={branch.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-secondary">
                    {getBranchBrandName(branch.id, 'short')}
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-2xl font-semibold text-ink">{branch.title}</h3>
                <p className="mt-4 whitespace-pre-line leading-7 text-secondary">{branch.description}</p>
                <p className="mt-4 flex items-start gap-2 whitespace-pre-line text-sm font-semibold text-primary">
                  <MapPin size={18} className="mt-0.5 shrink-0" />
                  {branch.location}
                </p>
                <div className="flex-1" />
                <Link
                  href={`/${branch.id}`}
                  className="mt-6 flex w-full items-center justify-center rounded-sm border border-primary px-5 py-3 text-sm font-bold tracking-wide text-primary transition hover:bg-primary hover:text-white"
                >
                  Lihat Profil Hotel
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
