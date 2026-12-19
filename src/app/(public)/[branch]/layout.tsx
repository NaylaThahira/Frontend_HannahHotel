import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getBranchBrandName, isValidBranch } from '@/lib/branches'

export function generateStaticParams() {
  return [{ branch: 'padang' }, { branch: 'painan' }]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string }>
}): Promise<Metadata> {
  const { branch } = await params
  if (!isValidBranch(branch)) return {}
  const brand = getBranchBrandName(branch, 'full')
  const city = branch === 'padang' ? 'Padang' : 'Painan'
  const title = `${brand} | Hannah Group`
  const description = `Informasi kamar, fasilitas, paket acara, berita, dan reservasi resmi ${brand} di ${city}, Sumatera Barat.`
  return {
    title,
    description,
    alternates: { canonical: `/${branch}` },
    openGraph: { title, description, url: `/${branch}`, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function BranchLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ branch: string }>
}) {
  const { branch } = await params
  if (!isValidBranch(branch)) {
    notFound()
  }

  return <>{children}</>
}
