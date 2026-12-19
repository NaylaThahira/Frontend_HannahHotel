import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import RoomsListing from '@/components/RoomsListing'
import { getBranchBrandName, isValidBranch } from '@/lib/branches'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string }>
}): Promise<Metadata> {
  const { branch } = await params
  if (!isValidBranch(branch)) return {}
  const brandFull = getBranchBrandName(branch, 'full')
  const title = `Katalog Kamar & Tarif | ${brandFull}`
  const description = `Lihat pilihan tipe kamar, fasilitas, dan tarif menginap resmi di ${brandFull}.`
  return {
    title,
    description,
    alternates: { canonical: `/${branch}/rooms` },
    openGraph: { title, description, url: `/${branch}/rooms`, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function BranchRoomsPage({
  params,
}: {
  params: Promise<{ branch: string }>
}) {
  const { branch } = await params
  if (!isValidBranch(branch)) {
    notFound()
  }
  return <RoomsListing location={branch} />
}
