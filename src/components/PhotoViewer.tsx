'use client'

import Image from 'next/image'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { resolveImageUrl } from '@/lib/api'

export type Photo = { src: string; title: string }
const ViewerContext = createContext<(index: number) => void>(() => {})

export function PhotoViewer({ photos, children }: { photos: Photo[]; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const touchStart = useRef<number | null>(null)
  const previousOverflow = useRef('')
  useEffect(() => {
    const element = dialog.current
    return () => {
      if (element?.open) document.body.style.overflow = previousOverflow.current
    }
  }, [])
  const [index, setIndex] = useState(0)
  const photo = photos[index]
  const move = (step: number) => setIndex(current => (current + step + photos.length) % photos.length)
  const close = () => dialog.current?.close()

  return (
    <ViewerContext.Provider value={selected => {
      setIndex(selected)
      previousOverflow.current = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      dialog.current?.showModal()
    }}>
      {children}
      <dialog
        data-lenis-prevent
        ref={dialog}
        aria-label="Penampil foto"
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-white backdrop:bg-black/80"
        onClose={() => { document.body.style.overflow = previousOverflow.current }}
        onClick={event => { if (event.target === event.currentTarget) close() }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1) }
          if (event.key === 'ArrowRight') { event.preventDefault(); move(1) }
        }}
        onTouchStart={event => { touchStart.current = event.touches[0].clientX }}
        onTouchEnd={event => {
          if (touchStart.current === null) return
          const distance = event.changedTouches[0].clientX - touchStart.current
          if (Math.abs(distance) > 50 && photos.length > 1) move(distance < 0 ? 1 : -1)
          touchStart.current = null
        }}
      >
        <button autoFocus type="button" aria-label="Tutup foto" onClick={close} className="absolute right-4 top-4 z-20 rounded-full bg-black/60 p-3 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">
          <X />
        </button>
        {photo && (
          <figure className="pointer-events-none flex h-full flex-col items-center justify-center gap-4 px-14 py-20 sm:px-24">
            <div className="relative min-h-0 w-full flex-1">
              <Image src={resolveImageUrl(photo.src)} alt={photo.title} fill sizes="100vw" unoptimized className="object-contain" />
            </div>
            <figcaption aria-live="polite" className="text-center text-sm">{photo.title} · {index + 1} / {photos.length}</figcaption>
          </figure>
        )}
        {photos.length > 1 && <>
          <button type="button" aria-label="Foto sebelumnya" onClick={() => move(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 hover:bg-white/20 sm:left-6"><ChevronLeft /></button>
          <button type="button" aria-label="Foto berikutnya" onClick={() => move(1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 hover:bg-white/20 sm:right-6"><ChevronRight /></button>
        </>}
      </dialog>
    </ViewerContext.Provider>
  )
}

export function PhotoButton({ index, title, className, children }: { index: number; title: string; className?: string; children?: ReactNode }) {
  const open = useContext(ViewerContext)
  return <button type="button" aria-label={`Perbesar foto ${title}`} onClick={() => open(index)} className={`cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange ${className || ''}`}>{children}</button>
}

export function PhotoGrid({ photos, className = 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4', square = false }: { photos: Photo[]; className?: string; square?: boolean }) {
  return <div className={className}>
    {photos.map((photo, index) => <PhotoButton key={`${photo.src}-${index}`} index={index} title={photo.title} className={`group relative w-full overflow-hidden rounded-xl bg-gray-100 shadow-md ${square ? 'aspect-square' : 'aspect-[4/3]'}`}>
      <Image src={resolveImageUrl(photo.src)} alt={photo.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-4 pt-10 text-left text-sm font-semibold text-white">{photo.title}</span>
    </PhotoButton>)}
  </div>
}
