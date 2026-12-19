"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Brand from './Brand'
import { getBranchBrandName, type BranchLogos } from '@/lib/branches'

type FooterLink = { label: string; url: string }

function isSafeFooterHref(url: unknown): url is string {
  if (typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export default function Footer({
  initialSettings = {},
  branchLogos,
}: {
  initialSettings?: Record<string, string>
  branchLogos?: BranchLogos
}) {
  const pathname = usePathname()

  // Gunakan PortalFooter khusus di halaman Portal Utama (/) agar Footer wilayah tidak terpengaruh
  if (pathname === '/') {
    return null
  }

  const activeBranch: 'padang' | 'painan' | null = pathname?.startsWith('/padang')
    ? 'padang'
    : pathname?.startsWith('/painan')
      ? 'painan'
      : null

  const isPadang = activeBranch === 'padang'
  const rawFooterLinks = isPadang
    ? (initialSettings.footer_links_padang || initialSettings.footer_links)
    : initialSettings.footer_links

  let safeCustomLinks: FooterLink[] = []
  if (rawFooterLinks) {
    try {
      const candidate = JSON.parse(rawFooterLinks)
      if (Array.isArray(candidate)) {
        safeCustomLinks = candidate.filter(
          (item): item is FooterLink =>
            Boolean(item && typeof item.label === 'string' && item.label.trim() && isSafeFooterHref(item.url))
        )
      }
    } catch {
      safeCustomLinks = []
    }
  }

  function scopeBranchHref(url: string, branch: 'padang' | 'painan'): string {
    const trimmed = url.trim()
    if (!trimmed.startsWith('/')) return trimmed
    if (trimmed === '/') return `/${branch}`
    if (trimmed.startsWith('/padang') || trimmed.startsWith('/painan')) return trimmed
    return `/${branch}${trimmed}`
  }

  const defaultBranchLinks: FooterLink[] = activeBranch
    ? [
        { label: `Beranda ${activeBranch === 'padang' ? 'Padang' : 'Painan'}`, url: `/${activeBranch}` },
        { label: 'Katalog Kamar', url: `/${activeBranch}/rooms` },
        { label: 'Fasilitas', url: `/${activeBranch}/facilities` },
        { label: 'Hubungi Kami', url: `/${activeBranch}/contact` },
      ]
    : [
        { label: getBranchBrandName('padang', 'withCity'), url: '/padang' },
        { label: getBranchBrandName('painan', 'withCity'), url: '/painan' },
      ]

  const branchLinks: FooterLink[] = activeBranch
    ? safeCustomLinks.length > 0
      ? safeCustomLinks.map((link) => ({
          label: link.label.trim(),
          url: scopeBranchHref(link.url, activeBranch),
        }))
      : defaultBranchLinks
    : [
        ...defaultBranchLinks,
        ...safeCustomLinks.filter((l) => l.url.startsWith('/padang') || l.url.startsWith('/painan') || l.url.startsWith('http')),
      ]

  const copyrightBrand = activeBranch ? getBranchBrandName(activeBranch, 'full') : "Hannah Group"

  const settings = {
    footer_about:
      (isPadang ? initialSettings.footer_about_padang : initialSettings.footer_about) ||
      initialSettings.footer_about ||
      "Kenyamanan Islami di Sumatera Barat. Menghadirkan pengalaman menginap yang damai dan sesuai nilai Syari'ah di Padang dan Painan.",
    footer_address:
      (isPadang ? initialSettings.footer_address_padang : initialSettings.footer_address) ||
      (isPadang ? "Jl. Andalas No.94, Padang, Sumatera Barat" : "Jl. Ilyas Yakub No.24, Painan, Pesisir Selatan"),
    footer_phone:
      (isPadang ? initialSettings.footer_phone_padang : initialSettings.footer_phone) ||
      initialSettings.footer_phone ||
      "0811 6617 717",
    footer_email: isPadang
      ? (initialSettings.footer_email_padang ?? "")
      : (initialSettings.footer_email || ""),
    footer_links: branchLinks,
  }

  const contactEmail = settings.footer_email.trim()

  return (
    <footer className="bg-gradient-to-br from-primary to-[#002814] text-white print:hidden">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-2 lg:grid-cols-3 lg:px-12">
        <div id="about">
          <Brand
            href={activeBranch ? `/${activeBranch}` : '/'}
            branch={activeBranch}
            customLogoUrl={activeBranch ? branchLogos?.[activeBranch] : undefined}
          />
          <p className="mt-5 max-w-xs text-sm leading-6 text-white/75">{settings.footer_about}</p>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-mint">Tautan Cepat</h2>
          <ul className="mt-5 space-y-3 text-sm text-white/80">
            {settings.footer_links.map((link: FooterLink, idx: number) => (
              <li key={idx}>
                <Link className="transition-colors hover:text-peach" href={link.url}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-mint">Kontak</h2>
          <ul className="mt-5 space-y-3 text-sm leading-6 text-white/80">
            <li>{settings.footer_address}</li>
            <li><a className="hover:text-peach" href={`tel:${settings.footer_phone.replace(/\D/g, '')}`}>{settings.footer_phone}</a></li>
            <li>
              <a
                className="hover:text-peach"
                href={contactEmail ? `mailto:${contactEmail}` : 'https://www.hannahhotelsyariah.com'}
                {...(!contactEmail ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {contactEmail || 'www.hannahhotelsyariah.com'}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-mint/10 px-5 py-6 text-center text-sm text-white/60">
        &copy; 2026 {copyrightBrand}. Seluruh hak cipta dilindungi.
      </div>
    </footer>
  )
}
