import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import NewsListing from '@/components/NewsListing'
import { SERVER_API_URL } from '@/lib/api'
import { getBranchBrandName, isValidBranch } from '@/lib/branches'
import type { NewsArticle } from '@/lib/news'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string }>
}): Promise<Metadata> {
  const { branch } = await params
  if (!isValidBranch(branch)) return {}
  const brandFull = getBranchBrandName(branch, 'full')
  const title = `Berita & Informasi Terbaru | ${brandFull}`
  const description = `Kumpulan berita terbaru, kegiatan, promo menginap, dan panduan wisata dari ${brandFull}.`
  return {
    title,
    description,
    alternates: { canonical: `/${branch}/berita` },
    openGraph: { title, description, url: `/${branch}/berita`, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

async function getBranchNews(branch: 'padang' | 'painan'): Promise<NewsArticle[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/news?location=${branch}`, {
      next: { revalidate: 300, tags: ['news', `news-${branch}`] },
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

async function getNewsSubtitle(branch: 'padang' | 'painan'): Promise<string> {
  const key = branch === 'padang' ? 'news_subtitle_padang' : 'news_subtitle'
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings?keys=${key}`, {
      next: { revalidate: 300, tags: ['settings'] },
    })
    if (!res.ok) return ''
    const data = await res.json()
    return typeof data[key] === 'string' ? data[key] : ''
  } catch {
    return ''
  }
}

export default async function BranchNewsPage({
  params,
}: {
  params: Promise<{ branch: string }>
}) {
  const { branch } = await params
  if (!isValidBranch(branch)) {
    notFound()
  }

  const [articles, customSubtitle] = await Promise.all([
    getBranchNews(branch),
    getNewsSubtitle(branch),
  ])

  const brandFull = getBranchBrandName(branch, 'full')
  const subtitle =
    customSubtitle.trim() ||
    `Informasi resmi, promo menginap, kegiatan terbaru, serta rekomendasi wisata pilihan di sekitar ${brandFull}.`

  return <NewsListing articles={articles} branch={branch} subtitle={subtitle} />
}
