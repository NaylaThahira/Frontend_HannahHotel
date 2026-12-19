'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { getHotelIcon } from '@/lib/hotel-icons'
import { resolveImageUrl } from '@/lib/api'
import type { CategorySalesCopyOverrides } from '@/lib/package-category-copy'
import PackagesEditorialShowcase from './PackagesEditorialShowcase'

export type FacilityItem = {
  id: number
  name: string
  description: string
  icon?: string
  imageUrl?: string
  facilities?: Array<string | { name: string; icon?: string }>
}

export type PackageItem = {
  id: number
  name: string
  category?: string
  price?: string
  description: string
  included?: string[]
  imageUrl?: string
}

export default function FacilitiesPackagesTabs({
  branch,
  branchLabel,
  initialTab = 'facilities',
  facilities,
  packages,
  categoryCopyOverrides,
  whatsappPhone,
}: {
  branch: 'padang' | 'painan'
  branchLabel: string
  initialTab?: 'facilities' | 'packages'
  facilities: FacilityItem[]
  packages: PackageItem[]
  categoryCopyOverrides?: CategorySalesCopyOverrides
  whatsappPhone?: string
}) {
  const [activeTab, setActiveTab] = useState<'facilities' | 'packages'>(initialTab)
  const pathname = usePathname()

  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab])

  const handleSelectTab = (tab: 'facilities' | 'packages') => {
    setActiveTab(tab)
    const nextUrl = tab === 'packages' ? `${pathname}?tab=packages` : pathname
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', nextUrl)
    }
  }

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      handleSelectTab(activeTab === 'facilities' ? 'packages' : 'facilities')
    }
  }

  return (
    <section className={activeTab === 'packages' ? 'bg-cream pt-10 sm:pt-12' : 'bg-cream px-4 pb-20 pt-10 sm:px-6 sm:pb-24 sm:pt-12 lg:px-8'}>
      {/* Segmented Tab Switcher */}
      <div className={activeTab === 'packages' ? 'px-4 sm:px-6 lg:px-8' : ''}>
        <div
          className="mx-auto mb-10 flex max-w-md rounded-full border border-primary/15 bg-white p-1.5 shadow-[0_4px_20px_rgba(0,82,42,0.06)] sm:mb-12"
          role="tablist"
          aria-label="Pilih kategori fasilitas atau paket"
        >
          <button
            id="tab-facilities"
            type="button"
            role="tab"
            aria-selected={activeTab === 'facilities'}
            aria-controls="panel-facilities"
            tabIndex={activeTab === 'facilities' ? 0 : -1}
            onClick={() => handleSelectTab('facilities')}
            onKeyDown={handleTabKeyDown}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold tracking-wide transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5 ${
              activeTab === 'facilities'
                ? 'bg-primary text-white shadow-sm'
                : 'text-primary/80 hover:bg-primary/5 hover:text-primary'
            }`}
          >
            Fasilitas
          </button>
          <button
            id="tab-packages"
            type="button"
            role="tab"
            aria-selected={activeTab === 'packages'}
            aria-controls="panel-packages"
            tabIndex={activeTab === 'packages' ? 0 : -1}
            onClick={() => handleSelectTab('packages')}
            onKeyDown={handleTabKeyDown}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold tracking-wide transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5 ${
              activeTab === 'packages'
                ? 'bg-primary text-white shadow-sm'
                : 'text-primary/80 hover:bg-primary/5 hover:text-primary'
            }`}
          >
            Paket
          </button>
        </div>
      </div>

      {/* Tab Panel: Fasilitas */}
      {activeTab === 'facilities' && (
        <div
          id="panel-facilities"
          role="tabpanel"
          aria-labelledby="tab-facilities"
          className="mx-auto grid max-w-6xl grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7 xl:grid-cols-3 xl:gap-8"
        >
          {facilities.length === 0 && (
            <p className="col-span-full rounded-2xl border border-primary/10 bg-white p-8 text-center text-secondary shadow-sm">
              {`Belum ada fasilitas untuk cabang ${branchLabel}.`}
            </p>
          )}
          {facilities.map((facility, index) => {
            const IconComp = getHotelIcon(facility.icon)
            return (
              <article
                key={facility.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-[0_6px_24px_rgba(25,55,37,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(25,55,37,0.12)]"
              >
                <div className="relative h-56 w-full overflow-hidden bg-[#e8f5ee] sm:h-64">
                  {facility.imageUrl ? (
                    <Image
                      src={resolveImageUrl(facility.imageUrl)}
                      alt={facility.name}
                      fill
                      loading={index < 3 ? 'eager' : 'lazy'}
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[#e8f5ee] text-primary">
                      <IconComp size={56} strokeWidth={1.4} aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8f5ee] text-primary">
                      <IconComp size={20} aria-hidden="true" />
                    </span>
                    <h2 className="font-display text-2xl font-semibold leading-snug text-primary">
                      {facility.name}
                    </h2>
                  </div>

                  <p className="mt-4 text-sm leading-7 text-secondary sm:text-[15px]">
                    {facility.description}
                  </p>

                  {(facility.facilities || []).length > 0 && (
                    <ul
                      className="mt-5 flex flex-wrap gap-2 pt-1"
                      aria-label={`Detail ${facility.name}`}
                    >
                      {facility.facilities!.map((item, idx) => {
                        const ItemIcon = getHotelIcon(typeof item === 'string' ? 'Check' : item.icon)
                        const name = typeof item === 'string' ? item : item.name
                        return (
                          <li
                            key={`${name}-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-primary/10 bg-[#f4f7f5] px-3 py-1 text-xs font-medium text-secondary"
                          >
                            <ItemIcon size={13} className="text-primary" aria-hidden="true" />
                            <span>{name}</span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Tab Panel: Paket */}
      {activeTab === 'packages' && (
        <div id="panel-packages" role="tabpanel" aria-labelledby="tab-packages">
          <PackagesEditorialShowcase
            branch={branch}
            branchLabel={branchLabel}
            packages={packages}
            categoryCopyOverrides={categoryCopyOverrides}
            whatsappPhone={whatsappPhone}
            onSwitchToFacilities={() => handleSelectTab('facilities')}
          />
        </div>
      )}
    </section>
  )
}
