import { headers } from 'next/headers';
import { BedDouble, Newspaper, Package } from "lucide-react";
import HomeManagement from "@/components/admin/HomeManagement";
import { SERVER_API_URL } from '@/lib/api';
import { getBranchBrandName, type HotelBranch } from '@/lib/branches';

export default async function AdminDashboardPage() {
  const location = (await headers()).get('x-hotel-location') === 'padang' ? 'padang' : 'painan';
  const brandName = getBranchBrandName(location, 'short');
  const settingsKeys = location === 'painan'
    ? 'home_hero_title,home_hero_subtitle,home_hero_image,brand_logo_painan,home_whatsapp_number,home_review_url,home_sections_order,tourist_attractions_json'
    : 'home_hero_title_padang,home_hero_subtitle_padang,home_hero_image_padang,brand_logo_padang,home_whatsapp_number_padang,home_review_url_padang,home_sections_order_padang,tourist_attractions_padang_json';

  let roomTypesCount = 0;
  let packagesCount = 0;
  let newsCount = 0;
  let ownBranch: HotelBranch | null = null;
  let settings: Record<string, string> | undefined = undefined;

  try {
    const [countRes, packagesRes, newsRes, branchesRes, settingsRes] = await Promise.all([
      fetch(`${SERVER_API_URL}/api/rooms/count?location=${location}`, { cache: "no-store" }),
      fetch(`${SERVER_API_URL}/api/packages?location=${location}`, { cache: "no-store" }),
      fetch(`${SERVER_API_URL}/api/news?location=${location}`, { cache: "no-store" }),
      fetch(`${SERVER_API_URL}/api/branches`, { cache: "no-store" }),
      fetch(`${SERVER_API_URL}/api/settings?keys=${settingsKeys}`, { cache: "no-store" }),
    ]);

    if (countRes.ok) {
      const data = await countRes.json();
      roomTypesCount = typeof data.count === 'number' ? data.count : 0;
    }
    if (packagesRes.ok) {
      const pkgs = await packagesRes.json();
      packagesCount = Array.isArray(pkgs) ? pkgs.length : 0;
    }
    if (newsRes.ok) {
      const articles = await newsRes.json();
      newsCount = Array.isArray(articles) ? articles.length : 0;
    }
    if (branchesRes.ok) {
      const branches: HotelBranch[] = await branchesRes.json();
      ownBranch = branches.find(item => item.id === location) || null;
    }
    if (settingsRes.ok) {
      settings = await settingsRes.json();
    }
  } catch (error) {
    console.error("Failed to fetch admin dashboard data:", error);
  }

  return (
    <div className="space-y-6">
      {/* Compact Live Content Summary Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-[#004d26] px-6 py-5 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5 text-white">
        <div className="absolute inset-0 opacity-10 pointer-events-none" aria-hidden="true">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg" id="patternId" width="100%" height="100%">
            <defs>
              <pattern id="a" patternUnits="userSpaceOnUse" width="20" height="20" patternTransform="scale(2) rotate(0)">
                <rect x="0" y="0" width="100%" height="100%" fill="hsla(0, 0%, 100%, 0)"/>
                <path d="M 10,-2.55e-7 V 20 Z M -1.1677362e-8,10 H 20 Z" strokeWidth="0.5" stroke="hsla(144, 49%, 81%, 1)" fill="none"/>
              </pattern>
            </defs>
            <rect width="800%" height="800%" transform="translate(0,0)" fill="url(#a)"/>
          </svg>
        </div>

        <div className="relative z-10 flex-1">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-cream tracking-tight">
            Ringkasan Konten {brandName}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-white/80 max-w-lg">
            Kelola profil cabang, tampilan beranda, logo, dan destinasi wisata melalui menu pengaturan di bawah ini.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-6 lg:gap-8">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-white/10 p-2.5 text-mint backdrop-blur-sm border border-white/10 shadow-inner">
              <BedDouble size={22} strokeWidth={2.3} aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider uppercase text-white/70">Jenis Kamar</p>
              <p className="text-2xl sm:text-3xl font-display font-bold text-cream leading-tight tabular-nums">{roomTypesCount}</p>
            </div>
          </div>

          <div className="hidden sm:block w-px h-11 bg-white/20 rounded-full" aria-hidden="true" />

          <div className="flex items-center gap-3">
            <div className="rounded-full bg-white/10 p-2.5 text-peach backdrop-blur-sm border border-white/10 shadow-inner">
              <Package size={22} strokeWidth={2.3} aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider uppercase text-white/70">Paket Aktif</p>
              <p className="text-2xl sm:text-3xl font-display font-bold text-cream leading-tight tabular-nums">{packagesCount}</p>
            </div>
          </div>

          <div className="hidden sm:block w-px h-11 bg-white/20 rounded-full" aria-hidden="true" />

          <div className="flex items-center gap-3">
            <div className="rounded-full bg-white/10 p-2.5 text-mint backdrop-blur-sm border border-white/10 shadow-inner">
              <Newspaper size={22} strokeWidth={2.3} aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider uppercase text-white/70">Berita Tayang</p>
              <p className="text-2xl sm:text-3xl font-display font-bold text-cream leading-tight tabular-nums">{newsCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Top-Tabbed Branch & Homepage Management Hub */}
      <HomeManagement initialSettings={settings} initialBranch={ownBranch} />
    </div>
  );
}
