import { PhotoViewer, PhotoGrid } from '@/components/PhotoViewer'
import { getBranchBrandName } from '@/lib/branches'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

export type GalleryItem = {
  id: number
  title: string
  imageUrl?: string
}

export default function Gallery({
  images = [],
  activeBranch,
}: {
  images?: GalleryItem[]
  activeBranch?: 'padang' | 'painan'
}) {
  const galleryImages = images.filter(image => !!image.imageUrl).slice(0, 6)
  const photos = galleryImages.map(image => ({ src: image.imageUrl!, title: image.title }))
  const galleryHref = activeBranch ? `/${activeBranch}/gallery` : '/padang/gallery'
  const branchLabel = activeBranch === 'padang' ? 'Padang' : activeBranch === 'painan' ? 'Painan' : ''
  const brandName = activeBranch ? getBranchBrandName(activeBranch, 'full') : 'Hannah Group'

  return (
    <section id="gallery" className="px-5 py-24 sm:px-10 lg:px-16" style={{ background: '#FCF9F8' }}>
      <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-16">
        {/* Header */}
        <div className="flex w-full max-w-[1072px] flex-col items-center gap-[15px] text-center">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-primary sm:text-5xl">
            Galeri
          </h2>
          <div className="max-w-[672px]">
            <p className="text-[18px] leading-[29px] text-[#404941]">
              Jelajahi keindahan dan fasilitas {brandName} melalui koleksi foto kami.
            </p>
          </div>
          <div className="mt-4 flex w-full items-center justify-center gap-4">
            <span className="h-[1px] w-16 bg-[#BFC9BE]"></span>
            <div
              className="flex h-3 w-3 items-center justify-center bg-[#BFC9BE]"
              style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
            ></div>
            <span className="h-[1px] w-16 bg-[#BFC9BE]"></span>
          </div>
        </div>

        {/* Masonry Grid or Empty State */}
        {galleryImages.length === 0 ? (
          <div className="w-full max-w-[1072px] rounded-xl border border-primary/10 bg-white p-12 text-center text-secondary shadow-sm">
            Koleksi foto galeri untuk wilayah {branchLabel || 'ini'} akan segera hadir.
          </div>
        ) : (
          <PhotoViewer photos={photos}>
            <PhotoGrid photos={photos} className="grid w-full max-w-[1072px] grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3" />
          </PhotoViewer>
        )}

        {/* Lihat Selengkapnya */}
        <div className="-mt-6 text-center">
          <Link
            href={galleryHref}
            className="group inline-flex items-center gap-2 text-sm font-bold tracking-wide text-primary transition-colors hover:text-orange"
          >
            <span>Lihat Galeri Lengkap</span>
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
