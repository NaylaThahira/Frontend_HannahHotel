'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Mail } from 'lucide-react'
import logoNavbar from '@/assets/logo/logo-navbar.svg'
import { type HotelBranch } from '@/lib/branches'
import { normalizeWhatsApp } from '@/lib/home-actions'
import { useBranchTransition } from './BranchTransitionLoader'

export interface PortalFooterData {
  padangWhatsapp?: string
  painanWhatsapp?: string
  email?: string
}

interface PortalFooterProps {
  branches?: HotelBranch[]
  contact?: PortalFooterData
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 fill-current" aria-hidden="true">
      <path d="M20.52 3.48A11.91 11.91 0 0 0 12.05 0C5.46 0 .1 5.36.1 11.95c0 2.1.55 4.15 1.6 5.96L0 24l6.25-1.64a11.94 11.94 0 0 0 5.8 1.48h.01C18.65 23.84 24 18.48 24 11.9c0-3.19-1.24-6.18-3.48-8.42Z" />
    </svg>
  )
}

export default function PortalFooter({ branches = [], contact }: PortalFooterProps) {
  const { triggerBranchIntro } = useBranchTransition()

  const branchLinks = (['padang', 'painan'] as const)
    .filter((id) => branches.length === 0 || branches.some((b) => b.id === id))
    .map((id) => ({
      id,
      label: id === 'padang' ? 'Cabang Padang' : 'Cabang Painan',
    }))

  const padangWa = contact?.padangWhatsapp ? normalizeWhatsApp(contact.padangWhatsapp) : ''
  const painanWa = contact?.painanWhatsapp ? normalizeWhatsApp(contact.painanWhatsapp) : ''
  const email = contact?.email?.trim() || ''

  const hasContactRow = Boolean(padangWa || painanWa || email)

  return (
    <footer
      aria-label="Footer Portal Hannah Hotel"
      className="border-t border-mint/15 bg-gradient-to-br from-primary to-[#002814] px-5 py-10 text-center text-white sm:px-8 sm:py-12"
    >
      <div className="mx-auto flex max-w-4xl flex-col items-center">
        {/* 1. Compact Centered Brand Logo */}
        <div className="pointer-events-none flex select-none flex-col items-center">
          <Image
            src={logoNavbar}
            alt="Hannah Hotel Syari'ah"
            className="h-12 w-auto object-contain sm:h-14"
          />
        </div>

        {/* 2. Real Active Branch Links */}
        {branchLinks.length > 0 && (
          <nav
            aria-label="Navigasi cabang hotel"
            className="mt-5 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-xs font-semibold tracking-wide text-white/95 sm:text-sm"
          >
            {branchLinks.map((branch) => (
              <Link
                key={branch.id}
                href={`/${branch.id}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                  triggerBranchIntro(branch.id)
                }}
                className="transition-colors hover:text-peach"
              >
                {branch.label}
              </Link>
            ))}
          </nav>
        )}

        {/* 3. Available Contacts Only (WhatsApp & Email from DB) */}
        {hasContactRow && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/80">
            {padangWa && (
              <a
                href={`https://wa.me/${padangWa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-peach"
              >
                <WhatsAppIcon />
                <span>WhatsApp Padang</span>
              </a>
            )}
            {painanWa && (
              <a
                href={`https://wa.me/${painanWa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-peach"
              >
                <WhatsAppIcon />
                <span>WhatsApp Painan</span>
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-peach"
              >
                <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{email}</span>
              </a>
            )}
          </div>
        )}

        {/* 4. Compact Copyright */}
        <p className="mt-6 w-full max-w-xs border-t border-white/10 pt-4 text-[11px] uppercase tracking-[0.18em] text-white/55">
          &copy; {new Date().getFullYear()} HANNAH HOTEL SYARI&apos;AH
        </p>
      </div>
    </footer>
  )
}

