import type { MetadataRoute } from 'next'
import { SERVER_API_URL } from '@/lib/api'

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.hannahhotelsyariah.com').replace(/\/$/, '')

type PublicRoom = { id: number; location?: string; updatedAt?: string }
type PublicPackage = { id: number; location?: string; updatedAt?: string }
type PublicNews = { slug: string; location?: string; updatedAt?: string; publishedAt?: string }

async function fetchPublicList<T>(endpoint: string): Promise<T[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}${endpoint}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data) ? (data as T[]) : []
  } catch {
    return []
  }
}

// Public URLs ONLY — admin routes (/admin, /adminPadang, /adminPainan) are strictly excluded
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
  ]

  const branches = ['padang', 'painan'] as const
  const branchStaticSubpaths = [
    { path: '', changeFrequency: 'weekly' as const, priority: 0.9 },
    { path: '/rooms', changeFrequency: 'weekly' as const, priority: 0.85 },
    { path: '/facilities', changeFrequency: 'weekly' as const, priority: 0.8 },
    { path: '/gallery', changeFrequency: 'monthly' as const, priority: 0.7 },
    { path: '/berita', changeFrequency: 'daily' as const, priority: 0.8 },
    { path: '/sejarah', changeFrequency: 'yearly' as const, priority: 0.6 },
    { path: '/visi-misi', changeFrequency: 'yearly' as const, priority: 0.6 },
    { path: '/contact', changeFrequency: 'monthly' as const, priority: 0.75 },
  ]

  for (const branch of branches) {
    for (const sub of branchStaticSubpaths) {
      staticRoutes.push({
        url: `${SITE_URL}/${branch}${sub.path}`,
        lastModified: now,
        changeFrequency: sub.changeFrequency,
        priority: sub.priority,
      })
    }
  }

  const [rooms, packages, news] = await Promise.all([
    fetchPublicList<PublicRoom>('/api/rooms'),
    fetchPublicList<PublicPackage>('/api/packages'),
    fetchPublicList<PublicNews>('/api/news'),
  ])

  const dynamicRoutes: MetadataRoute.Sitemap = []

  for (const room of rooms) {
    if ((room.location === 'padang' || room.location === 'painan') && room.id) {
      dynamicRoutes.push({
        url: `${SITE_URL}/${room.location}/rooms/${room.id}`,
        lastModified: room.updatedAt ? new Date(room.updatedAt) : now,
        changeFrequency: 'weekly',
        priority: 0.75,
      })
    }
  }

  for (const pkg of packages) {
    if ((pkg.location === 'padang' || pkg.location === 'painan') && pkg.id) {
      dynamicRoutes.push({
        url: `${SITE_URL}/${pkg.location}/packages/${pkg.id}`,
        lastModified: pkg.updatedAt ? new Date(pkg.updatedAt) : now,
        changeFrequency: 'weekly',
        priority: 0.7,
      })
    }
  }

  for (const article of news) {
    if ((article.location === 'padang' || article.location === 'painan') && article.slug) {
      const dateStr = article.updatedAt || article.publishedAt
      dynamicRoutes.push({
        url: `${SITE_URL}/${article.location}/berita/${encodeURIComponent(article.slug)}`,
        lastModified: dateStr ? new Date(dateStr) : now,
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    }
  }

  return [...staticRoutes, ...dynamicRoutes]
}
