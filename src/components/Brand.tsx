import Link from 'next/link'
import Image from 'next/image'
import logoNavbar from '@/assets/logo/logo-navbar.svg'
import logoGuestHouse from '@/assets/logo/logo-guest-house.svg'
import { resolveImageUrl } from '@/lib/api'
import { getBranchBrandName, type BranchId } from '@/lib/branches'

type BrandProps = {
  compact?: boolean
  href?: string
  branch?: BranchId | null
  customLogoUrl?: string | null
}

export default function Brand({
  compact = false,
  href = '/',
  branch,
  customLogoUrl,
}: BrandProps) {
  const isPadang = branch === 'padang'
  const brandLabel = branch ? getBranchBrandName(branch, 'full') : "Hannah Hotel Syari'ah"
  const resolvedCustom = customLogoUrl?.trim() ? resolveImageUrl(customLogoUrl.trim()) : ''
  const customSizeClass = compact
    ? 'h-8 w-auto object-contain'
    : 'h-10 sm:h-12 w-auto max-w-[200px] object-contain'
  const builtInSizeClass = isPadang
    ? compact
      ? 'h-8 w-auto object-contain'
      : 'h-10 sm:h-12 w-auto max-w-[210px] object-contain'
    : compact
      ? 'h-10 w-auto object-contain'
      : 'h-12 sm:h-[60px] w-auto max-w-[210px] object-contain'

  return (
    <Link href={href} className="group flex items-center" aria-label={`${brandLabel} - Beranda`}>
      {resolvedCustom ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resolvedCustom} alt={brandLabel} className={customSizeClass} />
      ) : (
        <Image
          src={isPadang ? logoGuestHouse : logoNavbar}
          alt={brandLabel}
          className={builtInSizeClass}
          priority
        />
      )}
    </Link>
  )
}
