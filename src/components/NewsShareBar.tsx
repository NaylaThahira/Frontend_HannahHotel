'use client'

import { useState } from 'react'
import { Check, Link2, Share2 } from 'lucide-react'

export default function NewsShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {}
  }

  const handleWhatsApp = () => {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    const text = encodeURIComponent(`${title}\n${url}`)
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
        Bagikan:
      </span>
      <button
        type="button"
        onClick={handleWhatsApp}
        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-white px-3.5 py-2 text-xs font-semibold text-primary transition hover:border-primary hover:bg-primary hover:text-white"
      >
        <Share2 className="size-3.5" />
        <span>WhatsApp</span>
      </button>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-white px-3.5 py-2 text-xs font-semibold text-primary transition hover:border-primary hover:bg-primary hover:text-white"
      >
        {copied ? <Check className="size-3.5 text-emerald-600" /> : <Link2 className="size-3.5" />}
        <span>{copied ? 'Tautan Disalin' : 'Salin Tautan'}</span>
      </button>
    </div>
  )
}
