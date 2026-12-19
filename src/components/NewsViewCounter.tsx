'use client'

import { useEffect, useRef, useState } from 'react'
import { Eye } from 'lucide-react'
import { API_URL } from '@/lib/api'
import type { BranchId } from '@/lib/branches'

export default function NewsViewCounter({
  branch,
  slug,
  initialViews = 0,
}: {
  branch: BranchId
  slug: string
  initialViews?: number
}) {
  const [views, setViews] = useState<number>(initialViews)
  const recordedRef = useRef(false)

  useEffect(() => {
    if (recordedRef.current) return
    recordedRef.current = true

    let active = true
    fetch(`${API_URL}/api/news/${encodeURIComponent(slug)}/view?location=${branch}`, {
      method: 'POST',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.views === 'number') {
          setViews(data.views)
        }
      })
      .catch(() => {
        // Ignore network errors for analytics counter
      })

    return () => {
      active = false
    }
  }, [branch, slug])

  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-secondary tabular-nums">
      <Eye className="size-3.5 text-primary/70" aria-hidden="true" />
      <span>{views.toLocaleString('id-ID')} kali dilihat</span>
    </span>
  )
}
