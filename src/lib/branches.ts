export type BranchId = 'padang' | 'painan';

export type HotelBranch = {
  id: BranchId;
  title: string;
  imageUrl: string;
  description: string;
  location: string;
};

export type BranchLogos = {
  padang?: string;
  painan?: string;
};

export function getBranchBrandName(
  branch: BranchId,
  variant: 'short' | 'full' | 'withCity' = 'full'
): string {
  if (branch === 'padang') {
    if (variant === 'short') return 'Hannah Guest House';
    if (variant === 'withCity') return 'Hannah Guest House Padang';
    return "Hannah Guest House Syari'ah";
  }
  if (variant === 'short') return 'Hannah Hotel Painan';
  if (variant === 'withCity') return 'Hannah Hotel Painan';
  return "Hannah Hotel Syari'ah Painan";
}

export const defaultBranches: HotelBranch[] = (['padang', 'painan'] as const).map((id) => {
  const label = id === 'padang' ? 'Padang' : 'Painan';
  const title = getBranchBrandName(id, 'full');
  return {
    id,
    title,
    imageUrl: '',
    description: `Nikmati kenyamanan menginap di ${title}. Temukan pilihan kamar yang sesuai untuk Anda.`,
    location: label,
  };
});

export function isValidBranch(value: string): value is BranchId {
  return value === 'padang' || value === 'painan';
}
