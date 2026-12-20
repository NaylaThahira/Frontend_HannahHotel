import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import PageIntro from '@/components/PageIntro'
import { SERVER_API_URL, resolveImageUrl } from '@/lib/api'
import { getBranchBrandName } from '@/lib/branches'

async function getRooms(location?: string) {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/rooms${location ? `?location=${location}` : ''}`, {
      next: { revalidate: 300, tags: ['rooms'] },
    })
    if (!res.ok) return []
    return res.json()
  } catch (error) {
    console.error(error)
    return []
  }
}

async function getSettings() {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings?keys=rooms_subtitle,rooms_subtitle_padang`, {
      next: { revalidate: 300, tags: ['settings'] },
    })
    if (!res.ok) return {}
    return res.json()
  } catch (error) {
    console.error(error)
    return {}
  }
}

type RoomListingItem = {
  id: number
  name: string
  location?: string
  price?: string
  description?: string
  imageUrl?: string
  note?: string
  facilities?: Array<string | { name: string }>
}

export default async function RoomsListing({ location }: { location?: 'padang' | 'painan' }) {
  const [rooms, settings] = await Promise.all([getRooms(location) as Promise<RoomListingItem[]>, getSettings()])
  const roomsSubtitle =
    settings[location === 'padang' ? 'rooms_subtitle_padang' : 'rooms_subtitle'] ||
    "Temukan ruang istirahat yang dirancang untuk ketenangan Anda. Setiap kamar menghadirkan kenyamanan modern dalam suasana yang hangat dan sesuai prinsip Syari'ah."

  return (
    <>
      <PageIntro
        patterned
        title={location ? `Kamar ${getBranchBrandName(location, 'short')}` : 'Kamar Hannah Group'}
        description={roomsSubtitle}
      />
      <section className="bg-cream px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-14">
          {(location ? [location] : ['padang', 'painan']).map((branch) => {
            const branchRooms = rooms.filter((room) => room.location === branch)
            return (
              <section key={branch} aria-label={`Kamar ${branch}`}>
                {branchRooms.length === 0 && (
                  <p className="rounded-lg border border-primary/10 bg-white p-8 text-secondary">
                    {`Kamar ${branch === 'padang' ? 'Padang' : 'Painan'} belum tersedia.`}
                  </p>
                )}
                <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                  {branchRooms.map((room, index) => (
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
                            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 360px"
                            loading={index < 2 ? 'eager' : 'lazy'}
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gray-200 text-gray-500">
                            Foto belum tersedia
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col px-4 pt-4 pb-3 sm:pb-4">
                        <h2 className="font-display text-xl leading-tight font-semibold text-primary sm:text-2xl">{room.name}</h2>
                        {room.note && (
                          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-secondary/70">
                            {room.note}
                          </p>
                        )}
                        {room.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-secondary">{room.description}</p>}
                        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`Fasilitas ${room.name}`}>
                          {(room.facilities || []).slice(0, 3).map((amenity, i) => {
                            const name = typeof amenity === 'string' ? amenity : amenity.name
                            return (
                              <li
                                key={`${name}-${i}`}
                                className="rounded-full bg-primary/5 px-2.5 py-1 text-xs font-medium text-secondary"
                              >
                                {name}
                              </li>
                            )
                          })}
                          {(room.facilities?.length ?? 0) > 3 && (
                            <li className="px-1 py-1 text-xs font-medium text-secondary">dll.</li>
                          )}
                        </ul>
                        <div className="flex-1" />
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-3">
                          {room.price && (
                            <p className="text-base font-bold text-primary">
                              {room.price} <span className="text-xs font-normal text-secondary">/ malam</span>
                            </p>
                          )}
                          <Link
                            href={
                              location
                                ? `/${location}/rooms/${room.id}`
                                : `/${room.location || 'painan'}/rooms/${room.id}`
                            }
                            prefetch={false}
                            aria-label={`Lihat detail kamar ${room.name}`}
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
              </section>
            )
          })}
        </div>
      </section>
    </>
  )
}
