"use client";

import { adminApi, adminFetch, adminLocation } from '@/lib/admin-api';
import { resolveImageUrl } from '@/lib/api';
import { attractionsKey, defaultPainanAttractions, parseAttractions } from '@/lib/attractions';
import { getBranchBrandName, type HotelBranch } from '@/lib/branches';
import { useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import {
  Check,
  X,
  Upload,
  GripVertical,
  Image as ImageIcon,
  AlignLeft,
  MapPin,
  Sparkles,
  Building2,
} from "lucide-react";
import Image from "next/image";
import AttractionsManagement from './AttractionsManagement';
import BranchManagement from './BranchManagement';
import HomeActionsSettings from './HomeActionsSettings';
import LogoManagement from './LogoManagement';

type Tab = 'branch' | 'hero' | 'logo' | 'attractions' | 'order';

const VALID_TABS: Tab[] = ['branch', 'hero', 'logo', 'attractions', 'order'];

const DEFAULT_SECTIONS = [
  { id: 'hero', label: 'Hero Section' },
  { id: 'trustbar', label: 'Trust Bar (Keunggulan)' },
  { id: 'rooms', label: 'Informasi Cabang & Kamar' },
  { id: 'attractions', label: 'Destinasi Wisata Sekitar' },
  { id: 'gallery', label: 'Galeri Foto' },
  { id: 'news', label: 'Berita Terbaru' }
];

function parseInitialOrder(raw?: string): string[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.includes('news') ? parsed : [...parsed, 'news'];
      }
    } catch {}
  }
  return DEFAULT_SECTIONS.map(s => s.id);
}

export default function HomeManagementPage({
  initialSettings,
  initialBranch = null,
}: {
  initialSettings?: Record<string, string>;
  initialBranch?: HotelBranch | null;
}) {
  const pathname = usePathname();
  const location = adminLocation(pathname);
  const isPadang = location === 'padang';
  const brandName = getBranchBrandName(isPadang ? 'padang' : 'painan', 'short');

  const heroTitleKey = isPadang ? 'home_hero_title_padang' : 'home_hero_title';
  const heroSubtitleKey = isPadang ? 'home_hero_subtitle_padang' : 'home_hero_subtitle';
  const heroImageKey = isPadang ? 'home_hero_image_padang' : 'home_hero_image';
  const whatsappKey = isPadang ? 'home_whatsapp_number_padang' : 'home_whatsapp_number';
  const reviewUrlKey = isPadang ? 'home_review_url_padang' : 'home_review_url';
  const sectionsOrderKey = isPadang ? 'home_sections_order_padang' : 'home_sections_order';
  const brandLogoKey = isPadang ? 'brand_logo_padang' : 'brand_logo_painan';
  const currentAttractionsKey = attractionsKey(location);

  const [activeTab, setActiveTab] = useState<Tab>('branch');
  const [isLoading, setIsLoading] = useState(!initialSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Hero & Floating Actions State
  const [heroTitle, setHeroTitle] = useState(initialSettings?.[heroTitleKey] || "");
  const [heroSubtitle, setHeroSubtitle] = useState(initialSettings?.[heroSubtitleKey] || "");
  const [heroImage, setHeroImage] = useState(initialSettings?.[heroImageKey] || "");
  const [brandLogo, setBrandLogo] = useState(initialSettings?.[brandLogoKey] || "");
  const [whatsappNumber, setWhatsappNumber] = useState(initialSettings?.[whatsappKey] || "");
  const [reviewUrl, setReviewUrl] = useState(initialSettings?.[reviewUrlKey] || "");
  const [selectedHeroFile, setSelectedHeroFile] = useState<File | null>(null);

  // Order State
  const [sectionsOrder, setSectionsOrder] = useState<string[]>(() =>
    parseInitialOrder(initialSettings?.[sectionsOrderKey])
  );

  // Restore ?tab=... from URL on initial mount
  useEffect(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('tab') as Tab | null;
      if (param && VALID_TABS.includes(param)) {
        setActiveTab(param);
      }
    } catch {}
  }, []);

  const selectTab = (tab: Tab) => {
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    } catch {}
  };

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const keys = [
        heroTitleKey,
        heroSubtitleKey,
        heroImageKey,
        brandLogoKey,
        whatsappKey,
        reviewUrlKey,
        sectionsOrderKey,
        currentAttractionsKey,
      ].join(',');
      const res = await adminFetch(`${adminApi(location)}/api/settings?keys=${keys}`);
      const data = await res.json();

      setHeroTitle(data[heroTitleKey] || "");
      setHeroSubtitle(data[heroSubtitleKey] || "");
      setHeroImage(data[heroImageKey] || "");
      setBrandLogo(data[brandLogoKey] || "");
      setWhatsappNumber(data[whatsappKey] || "");
      setReviewUrl(data[reviewUrlKey] || "");
      setSectionsOrder(parseInitialOrder(data[sectionsOrderKey]));
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [
    location,
    heroTitleKey,
    heroSubtitleKey,
    heroImageKey,
    brandLogoKey,
    whatsappKey,
    reviewUrlKey,
    sectionsOrderKey,
    currentAttractionsKey,
  ]);

  useEffect(() => {
    if (!initialSettings) {
      fetchSettings();
    }
  }, [initialSettings, fetchSettings]);

  const showAlert = (type: 'success' | 'error', text: string) => {
    setAlertMessage({ type, text });
    setTimeout(() => setAlertMessage(null), 3000);
  };

  const handleSaveHeroText = async () => {
    setIsSaving(true);
    try {
      const res = await adminFetch(`${adminApi(location)}/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [heroTitleKey]: heroTitle,
          [heroSubtitleKey]: heroSubtitle,
        }),
      });
      if (!res.ok) throw new Error();
      showAlert('success', 'Teks Hero berhasil disimpan!');
    } catch {
      showAlert('error', 'Gagal menyimpan teks Hero');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveHeroImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHeroFile) return;

    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append("image", selectedHeroFile);

      const res = await adminFetch(`${adminApi(location)}/api/settings/upload-hero`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error();
      const data = await res.json();
      setHeroImage(data.imageUrl);
      setSelectedHeroFile(null);
      showAlert('success', 'Gambar Hero berhasil diperbarui!');
    } catch {
      showAlert('error', 'Gagal mengunggah gambar Hero');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveOrder = async () => {
    setIsSaving(true);
    try {
      const res = await adminFetch(`${adminApi(location)}/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [sectionsOrderKey]: JSON.stringify(sectionsOrder),
        }),
      });
      if (!res.ok) throw new Error();
      showAlert('success', 'Urutan beranda berhasil disimpan!');
    } catch {
      showAlert('error', 'Gagal menyimpan urutan');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newOrder = [...sectionsOrder];
    const temp = newOrder[index - 1];
    newOrder[index - 1] = newOrder[index];
    newOrder[index] = temp;
    setSectionsOrder(newOrder);
  };

  const handleMoveDown = (index: number) => {
    if (index === sectionsOrder.length - 1) return;
    const newOrder = [...sectionsOrder];
    const temp = newOrder[index + 1];
    newOrder[index + 1] = newOrder[index];
    newOrder[index] = temp;
    setSectionsOrder(newOrder);
  };

  if (isLoading) {
    return <div className="flex h-64 items-center justify-center">Memuat data...</div>;
  }

  const initialAttractions = initialSettings
    ? parseAttractions(
        initialSettings[currentAttractionsKey],
        isPadang ? [] : defaultPainanAttractions
      )
    : null;

  const navTabs: Array<{
    id: Tab;
    label: string;
    hint: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }> = [
    {
      id: 'branch',
      label: 'Profil Cabang',
      hint: 'Kartu portal & alamat',
      icon: Building2,
    },
    {
      id: 'hero',
      label: 'Hero & Tombol Aksi',
      hint: 'Banner, WA & Ulasan',
      icon: ImageIcon,
    },
    {
      id: 'logo',
      label: 'Logo Cabang',
      hint: 'Navbar, Footer & Intro',
      icon: Sparkles,
    },
    {
      id: 'attractions',
      label: 'Destinasi Wisata',
      hint: 'Foto & Link Maps',
      icon: MapPin,
    },
    {
      id: 'order',
      label: 'Urutan Beranda',
      hint: 'Susunan tampilan',
      icon: AlignLeft,
    },
  ];

  return (
    <div className="relative w-full space-y-6">
      {/* Custom Toast Alert */}
      {alertMessage && (
        <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`flex items-center gap-3 rounded-xl px-5 py-3.5 text-white shadow-lg ${
              alertMessage.type === 'success' ? 'bg-mint-ink' : 'bg-red-600'
            }`}
          >
            {alertMessage.type === 'success' ? <Check size={20} /> : <X size={20} />}
            <p className="text-base font-medium">{alertMessage.text}</p>
            <button
              onClick={() => setAlertMessage(null)}
              className="ml-2 text-white/70 transition-colors hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* High-Visibility Unified Top Navigation Hub */}
      <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Pengaturan Cabang &amp; Beranda ({brandName})
          </p>
          <span className="text-xs text-gray-500">Pilih menu di bawah untuk mulai mengedit</span>
        </div>

        <div
          role="tablist"
          aria-label="Menu pengaturan cabang dan beranda"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
        >
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectTab(tab.id)}
                className={`group flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${
                  isActive
                    ? 'border-primary bg-primary text-white shadow-md ring-2 ring-primary/15'
                    : 'border-gray-200 bg-gray-50/80 text-gray-800 hover:border-primary/40 hover:bg-cream hover:text-primary'
                }`}
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-white/15 text-mint'
                      : 'bg-white text-primary shadow-xs group-hover:bg-primary/10'
                  }`}
                >
                  <Icon size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold leading-tight">
                    {tab.label}
                  </span>
                  <span
                    className={`mt-0.5 block truncate text-[11px] leading-tight ${
                      isActive ? 'text-white/80' : 'text-gray-500'
                    }`}
                  >
                    {tab.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Panel Content (kept mounted to preserve saved state across tab switches) */}
      <div>
        {/* TAB 1: PROFIL CABANG */}
        <div className={activeTab === 'branch' ? '' : 'hidden'}>
          <BranchManagement initialBranch={initialBranch} />
        </div>

        {/* TAB 2: HERO & TOMBOL AKSI */}
        <div className={activeTab === 'hero' ? 'space-y-6' : 'hidden'}>
            <HomeActionsSettings initialWhatsapp={whatsappNumber} initialReviewUrl={reviewUrl} />

            <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
              <h3 className="text-xl font-bold text-gray-900">Teks Utama Hero</h3>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">Judul Utama</label>
                  <input
                    type="text"
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder={
                      isPadang ? "Hannah Guest House Syari'ah" : "Hannah Hotel Syari'ah Painan"
                    }
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Deskripsi / Subjudul
                  </label>
                  <textarea
                    rows={3}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Nikmati kenyamanan menginap..."
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSaveHeroText}
                  disabled={isSaving}
                  className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan Teks'}
                </button>
              </div>
            </div>

            <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
              <h3 className="text-xl font-bold text-gray-900">Gambar Latar Belakang (Hero Image)</h3>

              {heroImage && (
                <div className="relative h-64 w-full overflow-hidden rounded-xl border border-gray-200 shadow-inner">
                  <Image
                    src={resolveImageUrl(heroImage)}
                    alt="Hero"
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 768px"
                    className="object-cover"
                  />
                  <div className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-primary backdrop-blur-sm">
                    Gambar Saat Ini
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveHeroImage} className="space-y-4">
                <label
                  htmlFor="hero-upload"
                  className="mt-1 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 px-6 py-10 transition-colors hover:border-primary/50 hover:bg-gray-50"
                >
                  <Upload className="mb-4 h-10 w-10 text-gray-400" />
                  <div className="text-center text-sm leading-6 text-gray-600">
                    <span className="font-semibold text-primary transition-colors hover:text-mint-ink">
                      Klik untuk memilih foto baru
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    Disarankan: 1920x1080 (Landscape). Format: JPG, PNG, WEBP maks 5MB.
                  </p>

                  {selectedHeroFile && (
                    <div className="mt-4 inline-flex items-center rounded-full border border-mint/20 bg-mint/10 px-4 py-1.5 text-sm font-medium text-primary">
                      <Check size={16} className="mr-2" />
                      File terpilih: {selectedHeroFile.name}
                    </div>
                  )}

                  <input
                    id="hero-upload"
                    type="file"
                    className="sr-only"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) {
                        showAlert('error', 'Ukuran gambar hero maksimal 5 MB.');
                        e.target.value = '';
                        setSelectedHeroFile(null);
                        return;
                      }
                      if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                        showAlert('error', 'Format gambar hero harus JPG, PNG, atau WEBP.');
                        e.target.value = '';
                        setSelectedHeroFile(null);
                        return;
                      }
                      setSelectedHeroFile(file);
                    }}
                  />
                </label>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSaving || !selectedHeroFile}
                    className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isSaving ? 'Mengunggah...' : 'Unggah & Simpan Gambar'}
                  </button>
                </div>
              </form>
            </div>
        </div>

        {/* TAB 3: LOGO CABANG */}
        <div className={activeTab === 'logo' ? '' : 'hidden'}>
          <LogoManagement initialLogoUrl={brandLogo} />
        </div>

        {/* TAB 4: DESTINASI WISATA */}
        <div className={activeTab === 'attractions' ? '' : 'hidden'}>
          <AttractionsManagement initialItems={initialAttractions} />
        </div>

        {/* TAB 5: URUTAN BERANDA */}
        {activeTab === 'order' && (
          <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
            <div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">Urutan Konten Beranda</h3>
              <p className="text-sm text-gray-500">
                Atur urutan bagian yang tampil di halaman depan. Bagian paling atas (Hero) disarankan tidak dipindah, tetapi Anda bebas mengaturnya.
              </p>
            </div>

            <div className="mt-6 space-y-2">
              {sectionsOrder.map((sectionId, index) => {
                const sectionInfo = DEFAULT_SECTIONS.find((s) => s.id === sectionId);
                if (!sectionInfo) return null;
                return (
                  <div
                    key={sectionId}
                    className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="rounded border border-gray-200 bg-white p-1.5 text-gray-400 shadow-sm">
                        <GripVertical size={18} />
                      </div>
                      <span className="font-medium text-gray-700">
                        <span className="inline-block w-6 text-gray-400">{index + 1}.</span>
                        {sectionInfo.label}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        className="rounded p-1 text-gray-400 transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                        title="Geser ke atas"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 15l7-7 7 7"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleMoveDown(index)}
                        disabled={index === sectionsOrder.length - 1}
                        className="rounded p-1 text-gray-400 transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                        title="Geser ke bawah"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex justify-end border-t border-gray-100 pt-4">
              <button
                onClick={handleSaveOrder}
                disabled={isSaving}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan Urutan'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
