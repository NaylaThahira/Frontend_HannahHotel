'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Sparkles,
} from 'lucide-react'
import { resolveImageUrl } from '@/lib/api'
import { getBranchWhatsApp } from '@/lib/home-actions'
import {
  type CategorySalesCopyOverrides,
  DEFAULT_PACKAGE_CATEGORY,
  getCategorySalesCopy,
} from '@/lib/package-category-copy'
import type { PackageItem } from './FacilitiesPackagesTabs'

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]
const CAROUSEL_INTERVAL_MS = 1500

type CategoryGroup = {
  name: string
  slug: string
  indexLabel: string
  items: PackageItem[]
  leadItem: PackageItem
  galleryImages: Array<{ src: string; alt: string; id: number }>
}

function normalizeCategoryLabel(raw?: string): string {
  const trimmed = (raw || '').trim()
  if (!trimmed || trimmed === 'Umum') return DEFAULT_PACKAGE_CATEGORY
  return trimmed
}

function slugifyCategory(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'paket-lainnya'
  )
}

function buildCategoryGroups(packages: PackageItem[]): CategoryGroup[] {
  const map = new Map<string, PackageItem[]>()
  for (const pkg of packages) {
    const cat = normalizeCategoryLabel(pkg.category)
    const existing = map.get(cat)
    if (existing) {
      existing.push(pkg)
    } else {
      map.set(cat, [pkg])
    }
  }

  return Array.from(map.entries()).map(([name, items], idx) => {
    const leadItem = items.find((item) => Boolean(item.imageUrl)) || items[0]
    const withImages = items
      .filter((item) => Boolean(item.imageUrl))
      .map((item) => ({
        src: resolveImageUrl(item.imageUrl || ''),
        alt: item.name,
        id: item.id,
      }))

    return {
      name,
      slug: slugifyCategory(name),
      indexLabel: String(idx + 1).padStart(2, '0'),
      items,
      leadItem,
      galleryImages: withImages,
    }
  })
}

function EditorialCategorySection({
  group,
  branch,
  branchLabel,
  sectionIndex,
  categoryCopyOverrides,
}: {
  group: CategoryGroup
  branch: 'padang' | 'painan'
  branchLabel: string
  sectionIndex: number
  categoryCopyOverrides?: CategorySalesCopyOverrides
}) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const collageRef = useRef<HTMLDivElement | null>(null)

  // Task #9: Bidirectional Smooth Scroll-Driven Fold/Unfold Transition (like snap, but silky smooth)
  const { scrollYProgress: sectionScroll } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const smoothProgress = useSpring(sectionScroll, {
    stiffness: 115,
    damping: 26,
    mass: 0.55,
  })

  // As a category enters from bottom (0.08 -> 0.36) it unfolds/opens;
  // in center viewport (0.36 -> 0.56) it stays crisp & open;
  // as user scrolls down to the next category (0.56 -> 0.86) the previous category visibly folds/closes away;
  // scrolling back up reverses the spring envelope and re-opens the previous category smoothly.
  const sectionOpacity = useTransform(
    smoothProgress,
    sectionIndex === 0 ? [0, 0.2, 0.54, 0.82, 1] : [0, 0.1, 0.36, 0.56, 0.84, 1],
    sectionIndex === 0 ? [1, 1, 1, 0.14, 0.05] : [0.05, 0.18, 1, 1, 0.14, 0.05]
  )
  const sectionScale = useTransform(
    smoothProgress,
    sectionIndex === 0 ? [0, 0.2, 0.54, 0.84, 1] : [0, 0.1, 0.36, 0.56, 0.84, 1],
    sectionIndex === 0 ? [1, 1, 1, 0.9, 0.86] : [0.86, 0.91, 1, 1, 0.9, 0.86]
  )
  const sectionY = useTransform(
    smoothProgress,
    sectionIndex === 0 ? [0, 0.54, 0.86, 1] : [0, 0.36, 0.56, 0.86, 1],
    sectionIndex === 0 ? [0, 0, -64, -84] : [72, 0, 0, -64, -84]
  )
  const sectionRotateX = useTransform(
    smoothProgress,
    sectionIndex === 0 ? [0, 0.54, 0.86, 1] : [0, 0.36, 0.56, 0.86, 1],
    sectionIndex === 0 ? [0, 0, -7, -9] : [7, 0, 0, -7, -9]
  )

  const { scrollYProgress: collageScroll } = useScroll({
    target: collageRef,
    offset: ['start end', 'end start'],
  })
  const parallaxUp = useTransform(collageScroll, [0, 1], [16, -16])
  const parallaxDown = useTransform(collageScroll, [0, 1], [-12, 12])

  const salesCopy = useMemo(
    () => getCategorySalesCopy(group.name, branchLabel, categoryCopyOverrides),
    [group.name, branchLabel, categoryCopyOverrides]
  )

  const slides = group.galleryImages
  const hasMultipleSlides = slides.length > 1
  const [activeSlide, setActiveSlide] = useState(0)

  useEffect(() => {
    if (!hasMultipleSlides) return
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length)
    }, CAROUSEL_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [hasMultipleSlides, slides.length])

  const currentSlide = slides[activeSlide] || slides[0] || null
  const accentImages = group.galleryImages.slice(1, 4)

  return (
    <section
      ref={sectionRef}
      id={`category-${group.slug}`}
      className="scroll-mt-24 border-t border-[#DCD5C7]"
      data-testid={`package-category-section-${group.slug}`}
    >
      {/* Subtle Architectural Accent Band */}
      <div className="h-3 w-full bg-[#DFD9CC]/70 sm:h-4" aria-hidden="true" />

      <motion.div
        style={{
          opacity: sectionOpacity,
          scale: sectionScale,
          y: sectionY,
          rotateX: sectionRotateX,
          transformPerspective: 1400,
        }}
        data-testid={`package-category-motion-${group.slug}`}
        className="mx-auto max-w-6xl origin-center px-4 py-12 will-change-transform sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Sticky Left Architectural Rail (Branch pitch block removed per Point #7) */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-28">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold tracking-[0.2em] text-primary/70">
                  {group.indexLabel}
                </span>
                <span className="h-px flex-1 bg-[#CFC7B8]" />
              </div>

              <h2 className="mt-3 font-display text-2xl font-semibold leading-snug text-primary sm:text-3xl">
                {group.name}
              </h2>

              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-secondary/75">
                {group.items.length} Paket Tersedia
              </p>
            </div>
          </aside>

          {/* Right Editorial Flow (Starts directly with Hero Visual Preview; Category title stays solely on the left rail under the index number) */}
          <div className="space-y-10 lg:col-span-9 lg:space-y-12">
            {/* Layer 1: Non-Clickable Hero Visual Preview with 1.5s Auto-Carousel & No Price */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 20 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: false, amount: 0.18 }}
              transition={{ duration: 0.6, ease: LUXURY_EASE }}
              className="relative overflow-hidden rounded-xl border border-[#DFD8CA] bg-[#E8F2EC] shadow-[0_14px_38px_rgba(25,55,37,0.08)]"
              data-testid={`category-hero-preview-${group.slug}`}
            >
              <div className="relative aspect-[16/10] w-full select-none overflow-hidden sm:aspect-[16/9]">
                {currentSlide ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentSlide.src}
                      initial={{ opacity: 0.25, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.25, scale: 0.99 }}
                      transition={{ duration: 0.45, ease: LUXURY_EASE }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={currentSlide.src}
                        alt={currentSlide.alt}
                        fill
                        loading={sectionIndex === 0 ? 'eager' : 'lazy'}
                        sizes="(max-width: 1024px) 100vw, 72vw"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#e8f5ee] to-[#d5ebde] text-primary">
                    <Sparkles size={52} strokeWidth={1.3} />
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
                <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
                      {group.name}
                    </p>
                    <p className="font-display text-lg font-semibold text-white sm:text-2xl">
                      {currentSlide ? currentSlide.alt : group.leadItem.name}
                    </p>
                  </div>

                  {hasMultipleSlides && (
                    <div
                      className="flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1.5 backdrop-blur-sm"
                      aria-label="Indikator slide pratinjau paket"
                    >
                      {slides.map((s, idx) => (
                        <span
                          key={`${s.id}-${idx}`}
                          className={`block h-1.5 rounded-full transition-all duration-300 ${
                            idx === activeSlide ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Layer 3: Admin-Editable Sales Experience Highlights + Collage / Personal Service Recommendation */}
            <div
              ref={collageRef}
              className="grid grid-cols-1 items-start gap-8 md:grid-cols-12"
            >
              <div className="space-y-3.5 md:col-span-5">
                <p
                  className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary/70"
                  data-testid={`category-experience-title-${group.slug}`}
                >
                  {salesCopy.experienceTitle}
                </p>
                <p className="text-sm leading-7 text-secondary">
                  {salesCopy.experienceNarrative}
                </p>
                <ul className="space-y-2 pt-1.5">
                  {salesCopy.experienceHighlights.map((point, idx) => (
                    <li
                      key={`${point}-${idx}`}
                      className="flex items-start gap-2.5 text-xs leading-5 text-secondary sm:text-[13px]"
                    >
                      <CheckCircle2
                        size={15}
                        className="mt-0.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right Column: Asymmetric Collage (when >=2 extra photos) + Admin-Editable Service Box */}
              <div className="space-y-5 md:col-span-7">
                {accentImages.length >= 2 && (
                  <div className="grid grid-cols-12 gap-3 sm:gap-4">
                    <motion.div
                      style={{ y: parallaxUp }}
                      className="col-span-7 col-start-6 overflow-hidden rounded-lg border border-[#E2DACB] bg-white shadow-sm"
                    >
                      <div className="relative aspect-[16/10] w-full">
                        <Image
                          src={accentImages[0].src}
                          alt={accentImages[0].alt}
                          fill
                          sizes="(max-width: 768px) 60vw, 28vw"
                          className="object-cover"
                        />
                      </div>
                    </motion.div>

                    <motion.div
                      style={{ y: parallaxDown }}
                      className="col-span-6 -mt-4 overflow-hidden rounded-lg border border-[#E2DACB] bg-white shadow-sm sm:-mt-8"
                    >
                      <div className="relative aspect-[4/3] w-full">
                        <Image
                          src={accentImages[1].src}
                          alt={accentImages[1].alt}
                          fill
                          sizes="(max-width: 768px) 50vw, 24vw"
                          className="object-cover"
                        />
                      </div>
                    </motion.div>

                    {accentImages[2] && (
                      <motion.div
                        style={{ y: parallaxUp }}
                        className="col-span-6 col-start-6 overflow-hidden rounded-lg border border-[#E2DACB] bg-white shadow-sm"
                      >
                        <div className="relative aspect-[16/10] w-full">
                          <Image
                            src={accentImages[2].src}
                            alt={accentImages[2].alt}
                            fill
                            sizes="(max-width: 768px) 50vw, 24vw"
                            className="object-cover"
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}

                <div className="rounded-xl border border-[#E2DACB] bg-[#FBF9F5] p-5 sm:p-6">
                  <p
                    className="text-[11px] font-bold uppercase tracking-[0.18em] text-orange"
                    data-testid={`category-service-eyebrow-${group.slug}`}
                  >
                    {salesCopy.serviceEyebrow}
                  </p>
                  <p
                    className="mt-2 font-display text-lg font-semibold leading-snug text-primary"
                    data-testid={`category-service-title-${group.slug}`}
                  >
                    {salesCopy.serviceTitle}
                  </p>
                  <p className="mt-2 text-xs leading-6 text-secondary sm:text-sm">
                    {salesCopy.serviceBody}
                  </p>
                </div>
              </div>
            </div>

            {/* Layer 4: Smaller Compact Package Listing Cards (No Price on Cards!) */}
            <div className="border-t border-[#DCD5C7] pt-7">
              <div className="mb-4 flex items-center justify-between gap-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary/75">
                  Pilihan Paket {group.name}
                </p>
                <span className="text-xs text-secondary/75">
                  {group.items.length} pilihan
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((pkg, idx) => {
                  const pkgIncluded = Array.isArray(pkg.included) ? pkg.included : []

                  return (
                    <motion.div
                      key={pkg.id}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: false, amount: 0.15 }}
                      transition={{
                        duration: 0.4,
                        delay: Math.min(idx * 0.05, 0.2),
                        ease: LUXURY_EASE,
                      }}
                    >
                      <Link
                        href={`/${branch}/packages/${pkg.id}`}
                        data-testid={`compact-package-card-${pkg.id}`}
                        className="group flex h-full items-center gap-3 rounded-lg border border-[#E2DACB] bg-white p-2.5 shadow-[0_2px_12px_rgba(25,55,37,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_10px_24px_rgba(25,55,37,0.09)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-md bg-[#e8f5ee] sm:h-[72px] sm:w-24">
                          {pkg.imageUrl ? (
                            <Image
                              src={resolveImageUrl(pkg.imageUrl)}
                              alt={pkg.name}
                              fill
                              sizes="96px"
                              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-primary">
                              <Sparkles size={20} strokeWidth={1.5} />
                            </div>
                          )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                          <div>
                            <h4 className="truncate font-display text-base font-semibold leading-snug text-primary transition-colors group-hover:text-[#003d1f]">
                              {pkg.name}
                            </h4>
                            <p className="mt-0.5 truncate text-[11px] text-secondary/80">
                              {pkgIncluded.length > 0
                                ? `${pkgIncluded.length} fasilitas termasuk`
                                : 'Informasi lengkap & tarif'}
                            </p>
                          </div>

                          <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-primary">
                            <span>Lihat Detail</span>
                            <ArrowRight
                              size={12}
                              className="transition-transform duration-200 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}

export default function PackagesEditorialShowcase({
  branch,
  branchLabel,
  packages,
  categoryCopyOverrides,
  whatsappPhone,
  onSwitchToFacilities,
}: {
  branch: 'padang' | 'painan'
  branchLabel: string
  packages: PackageItem[]
  categoryCopyOverrides?: CategorySalesCopyOverrides
  whatsappPhone?: string
  onSwitchToFacilities: () => void
}) {
  const resolvedWhatsapp = whatsappPhone || getBranchWhatsApp(branch)
  const groups = useMemo(() => buildCategoryGroups(packages), [packages])

  const handleJumpToCategory = (group: CategoryGroup) => {
    document.getElementById(`category-${group.slug}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  if (packages.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-primary/15 bg-white p-7 text-center shadow-sm sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange">
            Informasi Paket {branchLabel}
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-primary sm:text-3xl">
            {branch === 'padang'
              ? 'Paket Menginap Cabang Padang Sedang Disiapkan'
              : `Belum Ada Paket untuk Cabang ${branchLabel}`}
          </h2>
          <p className="mt-3 text-sm leading-7 text-secondary sm:text-base">
            {branch === 'padang'
              ? 'Informasi paket menginap khusus cabang Padang saat ini masih dalam tahap diskusi oleh pihak manajemen dan terpisah dari daftar fasilitas hotel. Untuk reservasi kamar atau penawaran rombongan, silakan hubungi resepsionis cabang Padang.'
              : `Belum ada paket untuk cabang ${branchLabel}.`}
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onSwitchToFacilities}
              className="rounded-xl border border-primary px-5 py-2.5 text-sm font-bold text-primary transition hover:bg-primary hover:text-white"
            >
              Lihat Fasilitas Hotel {branchLabel}
            </button>
            <a
              href={`https://wa.me/${resolvedWhatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#003d1f]"
            >
              Hubungi Resepsionis {branchLabel}
            </a>
          </div>
        </div>
      </div>
    )
  }

  const brandName = branchLabel.toLowerCase() === 'padang' ? "Hannah Guest House Syari'ah" : `Hannah Hotel Syari'ah ${branchLabel}`
  const waConsultationText = `Halo ${brandName}, saya ingin berkonsultasi mengenai pilihan paket yang tersedia.`

  return (
    <MotionConfig reducedMotion="never">
      <div className="bg-cream text-ink" data-testid="packages-editorial-showcase">
        {/* 1. Editorial Asymmetric Intro Block */}
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-12 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: LUXURY_EASE }}
              className="order-2 lg:order-1 lg:col-span-5"
            >
              <p className="text-sm leading-7 text-secondary sm:text-[15px]">
                Pilihan paket di {brandName}, mulai dari ruang rapat, arisan dan kumpul keluarga, hingga acara spesial bersama orang terdekat.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: LUXURY_EASE }}
              className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7 lg:text-right"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-orange">
                Pilihan Paket {branchLabel}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-primary sm:text-4xl lg:text-[42px]">
                Penawaran Paket untuk Setiap Momen Istimewa
              </h2>
            </motion.div>
          </div>
        </div>

        {/* 2. Quick-Jump Category Overview Cards */}
        <div className="border-t border-[#E2DACB] bg-cream py-10 sm:py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-secondary/75">
                Eksplorasi Berdasarkan Kategori
              </p>
              <h3 className="mt-1.5 font-display text-2xl font-semibold text-primary sm:text-3xl">
                Pilih Kategori Paket Anda
              </h3>
            </div>

            <div
              className={`mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 ${
                groups.length >= 4
                  ? 'lg:grid-cols-4'
                  : groups.length === 3
                    ? 'lg:grid-cols-3'
                    : groups.length === 2
                      ? 'mx-auto max-w-3xl lg:grid-cols-2'
                      : 'mx-auto max-w-md lg:grid-cols-1'
              }`}
            >
              {groups.map((group, idx) => (
                <motion.button
                  key={group.name}
                  type="button"
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: Math.min(idx * 0.06, 0.24),
                    ease: LUXURY_EASE,
                  }}
                  onClick={() => handleJumpToCategory(group)}
                  className="group flex flex-col justify-between rounded-lg border border-[#E2DACB] bg-[#FBF9F5] p-5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-white hover:shadow-[0_12px_28px_rgba(25,55,37,0.08)]"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-secondary/70">
                      <span>{group.indexLabel}</span>
                      <span>{group.items.length} Paket</span>
                    </div>
                    <h4 className="mt-2.5 font-display text-xl font-semibold text-primary">
                      {group.name}
                    </h4>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#EAE3D6] pt-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary/75">
                      Lihat Kategori
                    </span>
                    <span className="grid size-7 place-items-center rounded border border-[#D8D0C0] bg-white text-primary transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white">
                      <ArrowDown size={13} aria-hidden="true" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Repeating Per-Category Editorial Sections with Scroll Fold/Unfold Animation */}
        {groups.map((group, idx) => (
          <EditorialCategorySection
            key={group.name}
            group={group}
            branch={branch}
            branchLabel={branchLabel}
            sectionIndex={idx}
            categoryCopyOverrides={categoryCopyOverrides}
          />
        ))}

        {/* 4. Bottom Minimalist Consultation CTA */}
        <div className="border-t border-[#DCD5C7] bg-cream px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange">
                Butuh Penawaran Khusus?
              </p>
              <p className="mt-1 font-display text-xl font-semibold text-primary sm:text-2xl">
                Konsultasikan kebutuhan acara &amp; paket Anda bersama tim kami
              </p>
            </div>
            <a
              href={`https://wa.me/${resolvedWhatsapp}?text=${encodeURIComponent(waConsultationText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-lg border border-primary/20 bg-primary px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#003d1f]"
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Hubungi Tim Reservasi {branchLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
