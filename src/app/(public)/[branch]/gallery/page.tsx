import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PhotoViewer, PhotoGrid } from '@/components/PhotoViewer'
import { SERVER_API_URL } from '@/lib/api'
import { getBranchBrandName, isValidBranch } from '@/lib/branches'

async function getGalleries(branch: 'padang' | 'painan') {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/galleries?location=${branch}`, {
      next: { revalidate: 300, tags: ['galleries', `galleries-${branch}`] },
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Failed to load gallery images', err)
    return []
  }
}

async function getSettings() {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings?keys=galleries_subtitle,galleries_subtitle_padang`, {
      next: { revalidate: 300, tags: ['settings'] },
    })
    if (!res.ok) return {}
    return res.json()
  } catch (err) {
    console.error('Failed to load gallery settings', err)
    return {}
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string }>
}): Promise<Metadata> {
  const { branch } = await params
  if (!isValidBranch(branch)) return {}
  const brandFull = getBranchBrandName(branch, 'full')
  const title = `Galeri Foto | ${brandFull}`
  const description = `Lihat koleksi foto kamar, fasilitas, dan suasana menginap di ${brandFull}.`
  return {
    title,
    description,
    alternates: { canonical: `/${branch}/gallery` },
    openGraph: { title, description, url: `/${branch}/gallery`, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function FullGalleryPage({
  params,
}: {
  params: Promise<{ branch: string }>
}) {
  const { branch } = await params
  if (!isValidBranch(branch)) {
    notFound()
  }

  const [galleryImages, settingsData] = await Promise.all([getGalleries(branch), getSettings()])
  const photos = galleryImages
    .filter((image: { imageUrl?: string }) => !!image.imageUrl)
    .map((image: { imageUrl: string; title: string }) => ({ src: image.imageUrl, title: image.title }))
  const branchLabel = branch === 'padang' ? 'Padang' : 'Painan'
  const brandFull = getBranchBrandName(branch, 'full')
  const brandShort = getBranchBrandName(branch, 'short')
  const subtitleKey = branch === 'padang' ? 'galleries_subtitle_padang' : 'galleries_subtitle'
  const galleriesSubtitle =
    settingsData[subtitleKey] ||
    `Jelajahi seluruh koleksi foto fasilitas, kamar, dan lingkungan sekitar ${brandFull}.`

  return (
    <div className="min-h-screen bg-[#FCF9F8] pb-16 pt-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mb-16 text-center">
          <h1 className="font-display text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            Galeri {brandShort}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600">{galleriesSubtitle}</p>
          <div className="mt-8 flex w-full items-center justify-center gap-4" aria-hidden="true">
            <span className="h-[1px] w-16 bg-[#BFC9BE]" />
            <div
              className="flex h-3 w-3 items-center justify-center bg-[#BFC9BE]"
              style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
            />
            <span className="h-[1px] w-16 bg-[#BFC9BE]" />
          </div>
        </div>

        {galleryImages.length === 0 ? (
          <div className="rounded-xl bg-white py-20 text-center text-gray-500 shadow-sm">
            Belum ada foto yang ditambahkan ke galeri cabang {branchLabel}.
          </div>
        ) : (
          <PhotoViewer photos={photos}>
            <PhotoGrid photos={photos} square className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" />
          </PhotoViewer>
        )}
      </div>
    </div>
  )
}
