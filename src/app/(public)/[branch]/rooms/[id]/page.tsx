import type { Metadata } from 'next'
import Image from 'next/image'
import { PhotoViewer, PhotoButton, PhotoGrid } from '@/components/PhotoViewer'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Check, Wifi, Tv, Wind, Coffee, Droplets, Bed, Thermometer, Car, Utensils, CigaretteOff } from 'lucide-react'
import { SERVER_API_URL, resolveImageUrl } from '@/lib/api'
import { getBranchBrandName, isValidBranch } from '@/lib/branches'
import { getBranchWhatsApp } from '@/lib/home-actions'

type RoomFacility = {
  name: string
  icon: string
}

type RoomData = {
  id: number
  name: string
  location?: string
  price?: string
  description: string
  imageUrl?: string
  detailImageUrls?: string[]
  facilities?: (RoomFacility | string)[]
}

const getIcon = (iconName: string) => {
  const icons: Record<string, typeof Check> = {
    Check,
    Wifi,
    Tv,
    Wind,
    Coffee,
    Droplets,
    Bed,
    Thermometer,
    Car,
    Utensils,
    CigaretteOff,
  }
  return icons[iconName] || Check
}

async function getRoom(id: string): Promise<RoomData | null> {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/rooms/${id}`, {
      next: { revalidate: 300, tags: ['rooms'] },
    })
    if (!res.ok) return null
    return res.json()
  } catch (error) {
    console.error(error)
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
    const res = await fetch(`${SERVER_API_URL}/api/rooms`, {
      next: { revalidate: 300, tags: ['rooms'] },
    })
    if (!res.ok) return []
    const rooms = (await res.json()) as RoomData[]
    if (!Array.isArray(rooms)) return []
    return rooms
      .filter((r) => r && (r.location === 'padang' || r.location === 'painan') && r.id)
      .map((r) => ({ branch: r.location as string, id: String(r.id) }))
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
  const room = await getRoom(id)
  if (!room || (room.location && room.location !== branch)) return {}

  const brandFull = getBranchBrandName(branch, 'full')
  const title = `${room.name} | ${brandFull}`
  const description = (room.description || `Informasi kamar ${room.name} di ${brandFull}`).slice(0, 158)
  const ogImage = room.imageUrl ? resolveImageUrl(room.imageUrl) : undefined

  return {
    title,
    description,
    alternates: { canonical: `/${branch}/rooms/${id}` },
    openGraph: {
      title,
      description,
      type: 'website',
      url: `/${branch}/rooms/${id}`,
      ...(ogImage ? { images: [{ url: ogImage, alt: room.name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  }
}

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ branch: string; id: string }>
}) {
  const { branch, id } = await params
  if (!isValidBranch(branch)) {
    notFound()
  }

  const [room, settings] = await Promise.all([getRoom(id), getWhatsappSettings()])
  if (!room || (room.location && room.location !== branch)) {
    notFound()
  }

  const activeBranch: 'padang' | 'painan' = branch
  const brandFull = getBranchBrandName(activeBranch, 'full')
  const brandShort = getBranchBrandName(activeBranch, 'short')
  const whatsappPhone = getBranchWhatsApp(
    activeBranch,
    activeBranch === 'padang' ? settings.home_whatsapp_number_padang : settings.home_whatsapp_number
  )
  const facilities =
    room.facilities && room.facilities.length > 0
      ? room.facilities.map((f: RoomFacility | string) => (typeof f === 'string' ? { name: f, icon: 'Check' } : f))
      : []

  const detailImages = Array.from(
    new Set<string>(
      [room.imageUrl, ...(Array.isArray(room.detailImageUrls) ? room.detailImageUrls : [])].filter(
        (image): image is string => typeof image === 'string' && !!image
      )
    )
  )
  const photos = detailImages.map((src, index) => ({
    src,
    title: index === 0 ? room.name : `${room.name} detail ${index}`,
  }))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HotelRoom',
    name: room.name,
    description: room.description,
    ...(room.imageUrl ? { image: resolveImageUrl(room.imageUrl) } : {}),
    containedInPlace: {
      '@type': 'Hotel',
      name: brandFull,
    },
  }

  return (
    <PhotoViewer photos={photos}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen bg-cream pb-20">
        {/* Hero Image Section */}
        <section className="relative h-[50vh] min-h-100 w-full bg-primary">
          {room.imageUrl ? (
            <Image
              src={resolveImageUrl(room.imageUrl)}
              alt={room.name}
              fill
              sizes="100vw"
              className="object-cover opacity-80"
              priority
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-primary opacity-80">
              <span className="text-xl text-white/60">Foto kamar belum tersedia</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-primary/90 to-transparent" />
          {room.imageUrl && <PhotoButton index={0} title={room.name} className="absolute inset-0" />}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-linear-to-b from-black/60 to-transparent px-5 pt-5 pb-12 sm:px-8 md:px-16">
            <div className="mx-auto max-w-6xl">
              <Link
                href={`/${activeBranch}/rooms`}
                aria-label="Kembali ke daftar kamar"
                className="group pointer-events-auto inline-flex items-center gap-2 py-2 text-sm font-semibold text-white transition-colors hover:text-peach hover:underline"
              >
                <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                Kembali
              </Link>
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-0 left-0 w-full p-8 md:p-16">
            <div className="mx-auto max-w-6xl">
              <nav aria-label="Breadcrumb" className="pointer-events-auto relative mb-4 flex items-center gap-2 text-sm font-semibold text-cream">
                <Link href={`/${activeBranch}`} className="hover:text-peach">
                  {brandShort}
                </Link>
                <span aria-hidden="true">/</span>
                <Link href={`/${activeBranch}/rooms`} className="hover:text-peach">
                  Kamar
                </Link>
              </nav>
              <h1 className="font-display text-4xl font-bold text-cream md:text-6xl">{room.name}</h1>
              {room.price && <p className="mt-4 text-xl font-medium text-peach">{room.price} / Malam</p>}
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-3">
            {/* Main Description */}
            <div className="space-y-8 lg:col-span-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-primary">Tentang Kamar Ini</h2>
                <span className="mt-3 block h-1 w-16 bg-orange" />
                <p className="mt-6 whitespace-pre-wrap text-lg leading-8 text-secondary">{room.description}</p>
              </div>

              {facilities.length > 0 && (
                <div>
                  <h3 className="font-display text-xl font-semibold text-primary">Fasilitas Kamar</h3>
                  <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {facilities.map((amenity: RoomFacility, index: number) => {
                      const IconComp = getIcon(amenity.icon)
                      return (
                        <li key={index} className="flex items-center font-medium text-secondary">
                          <IconComp className="mr-4 h-6 w-6 text-orange" aria-hidden="true" />
                          {amenity.name}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {detailImages.length > 0 && (
                <div className="pt-2">
                  <h3 className="font-display text-xl font-semibold text-primary">Detail Kamar</h3>
                  <PhotoGrid photos={photos} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" />
                </div>
              )}
            </div>

            {/* Booking Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-xl border border-[#e5e2e1] bg-white p-6 shadow-lg">
                <h2 className="font-display text-xl font-semibold text-primary">Reservasi</h2>
                <p className="mt-2 text-sm text-secondary">
                  Tertarik untuk menginap di kamar ini? Hubungi kami sekarang untuk memastikan ketersediaan.
                </p>

                <div className="mt-6 rounded-lg border border-[#e5e2e1] bg-cream p-4">
                  <p className="mb-1 text-sm font-medium text-secondary">Tarif Kamar</p>
                  <p className="text-2xl font-bold text-primary">{room.price || 'Hubungi Reservasi'}</p>
                </div>

                <a
                  href={`https://wa.me/${whatsappPhone}?text=${encodeURIComponent(`Halo ${brandFull}, saya ingin reservasi kamar ${room.name}. Apakah masih tersedia?`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-md border border-primary bg-primary px-5 py-3 text-sm font-bold tracking-wide text-white transition hover:bg-[#003d1f]"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0">
                    <path d="M20.52 3.48A11.91 11.91 0 0 0 12.05 0C5.46 0 .1 5.36.1 11.95c0 2.1.55 4.15 1.6 5.96L0 24l6.25-1.64a11.94 11.94 0 0 0 5.8 1.48h.01C18.65 23.84 24 18.48 24 11.9c0-3.19-1.24-6.18-3.48-8.42ZM12.06 21.82a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.71.97.99-3.62-.24-.37a9.9 9.9 0 0 1-1.52-5.26c0-5.48 4.46-9.94 9.94-9.94a9.87 9.87 0 0 1 7.03 2.91 9.87 9.87 0 0 1 2.91 7.03c0 5.48-4.47 9.87-10 9.87Zm5.45-7.44c-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.18-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.3 1.27.49 1.7.62.72.23 1.37.2 1.88.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z" />
                  </svg>
                  Reservasi via WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PhotoViewer>
  )
}
