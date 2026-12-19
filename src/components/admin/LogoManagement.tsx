'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Check, RotateCcw, Sparkles, Upload } from 'lucide-react';
import logoNavbar from '@/assets/logo/logo-navbar.svg';
import logoGuestHouse from '@/assets/logo/logo-guest-house.svg';
import { adminApi, adminFetch, adminLocation } from '@/lib/admin-api';
import { resolveImageUrl } from '@/lib/api';
import { getBranchBrandName } from '@/lib/branches';

const ALLOWED_TYPES = ['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'];

export default function LogoManagement({
  initialLogoUrl = '',
}: {
  initialLogoUrl?: string;
}) {
  const pathname = usePathname();
  const location = adminLocation(pathname);
  const isPadang = location === 'padang';
  const brandName = getBranchBrandName(isPadang ? 'padang' : 'painan', 'full');
  const defaultLogo = isPadang ? logoGuestHouse : logoNavbar;

  const [logoUrl, setLogoUrl] = useState(initialLogoUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const previewRef = useRef('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    setLogoUrl(initialLogoUrl);
  }, [initialLogoUrl]);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    []
  );

  function handleSelectFile(file: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    if (!file) {
      previewRef.current = '';
      setPreviewUrl('');
      setSelectedFile(null);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setIsError(true);
      setMessage('Ukuran file logo maksimal 2 MB.');
      setSelectedFile(null);
      return;
    }
    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (!ALLOWED_TYPES.includes(file.type) || !['svg', 'png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      setIsError(true);
      setMessage('Format logo harus SVG, PNG, JPG, JPEG, atau WEBP.');
      setSelectedFile(null);
      return;
    }
    setMessage('');
    setIsError(false);
    previewRef.current = URL.createObjectURL(file);
    setPreviewUrl(previewRef.current);
    setSelectedFile(file);
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;
    setSaving(true);
    setMessage('');
    setIsError(false);
    try {
      const form = new FormData();
      form.append('logo', selectedFile);
      const res = await adminFetch(`${adminApi(location)}/api/settings/upload-logo`, {
        method: 'POST',
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah logo cabang');
      setLogoUrl(data.logoUrl || '');
      handleSelectFile(null);
      setMessage(
        'Logo cabang berhasil diperbarui! Navbar, Footer, dan Animasi Masuk cabang otomatis menggunakan logo baru ini.'
      );
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : 'Gagal mengunggah logo cabang');
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!confirm('Kembalikan logo cabang ke logo vektor SVG bawaan?')) return;
    setSaving(true);
    setMessage('');
    setIsError(false);
    try {
      const res = await adminFetch(`${adminApi(location)}/api/settings/logo`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mereset logo cabang');
      setLogoUrl('');
      handleSelectFile(null);
      setMessage('Logo cabang dikembalikan ke logo SVG bawaan beserta animasi kaligrafi penuh.');
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : 'Gagal mereset logo cabang');
    } finally {
      setSaving(false);
    }
  }

  const activeImageSrc = previewUrl || (logoUrl ? resolveImageUrl(logoUrl) : '');
  const isCustomActive = Boolean(logoUrl);

  return (
    <section className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h3 className="text-xl font-bold text-gray-900">Logo Identitas {brandName}</h3>
          <p className="mt-1.5 text-sm text-gray-500">
            Logo yang diatur di sini otomatis dipakai pada <strong>Navbar</strong>, <strong>Footer</strong>, dan <strong>Animasi Masuk (Routing)</strong> cabang {isPadang ? 'Padang' : 'Painan'}.
          </p>
        </div>
        {isCustomActive && (
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RotateCcw size={14} />
            Reset ke Logo Bawaan
          </button>
        )}
      </div>

      {message && (
        <p
          role="status"
          className={`rounded-lg p-3.5 text-sm font-medium ${
            isError ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'
          }`}
        >
          {message}
        </p>
      )}

      {/* Dual-Background Live Preview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary to-[#002814] p-6">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-mint">
            Pratinjau di Latar Gelap (Navbar, Footer &amp; Animasi Masuk)
          </p>
          <div className="flex h-24 items-center justify-center">
            {activeImageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImageSrc}
                alt={brandName}
                className="max-h-20 w-auto max-w-full rounded object-contain"
              />
            ) : (
              <Image
                src={defaultLogo}
                alt={brandName}
                className={isPadang ? 'h-14 w-auto object-contain' : 'h-[70px] w-auto object-contain'}
              />
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-6">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500">
            Pratinjau di Latar Terang
          </p>
          <div className="flex h-24 items-center justify-center rounded-lg bg-white p-3 shadow-inner">
            {activeImageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImageSrc}
                alt={brandName}
                className="max-h-18 w-auto max-w-full rounded object-contain"
              />
            ) : (
              <Image
                src={defaultLogo}
                alt={brandName}
                className={isPadang ? 'h-14 w-auto object-contain' : 'h-[70px] w-auto object-contain'}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mode Indicator */}
      <div className="flex items-start gap-3 rounded-lg border border-primary/15 bg-cream p-4 text-xs leading-5 text-secondary">
        <Sparkles size={16} className="mt-0.5 shrink-0 text-orange" />
        <div>
          <p className="font-semibold text-primary">
            Mode Animasi Masuk Aktif:{' '}
            {isCustomActive ? 'Cinematic Luxury Reveal (Logo Custom Admin)' : 'Calligraphy Stroke-Draw SVG (Logo Bawaan)'}
          </p>
          <p className="mt-0.5">
            Mendukung format <strong>SVG, PNG, JPG, JPEG, dan WEBP</strong> (maks. 2 MB). Untuk tampilan paling rapi tanpa kotak putih di navbar hijau tua, disarankan mengunggah <strong>SVG atau PNG transparan</strong>.
          </p>
        </div>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="space-y-4">
        <label
          htmlFor="branch-logo-upload"
          className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 px-6 py-8 transition-colors hover:border-primary/50 hover:bg-gray-50"
        >
          <Upload className="mb-3 h-9 w-9 text-gray-400" />
          <span className="text-sm font-semibold text-primary">Klik untuk memilih file logo baru</span>
          <p className="mt-1 text-xs text-gray-500">Format: SVG, PNG, JPG, JPEG, WEBP (Maksimal 2 MB)</p>

          {selectedFile && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-mint/30 bg-mint/15 px-4 py-1.5 text-xs font-semibold text-primary">
              <Check size={14} />
              <span>File terpilih: {selectedFile.name}</span>
            </div>
          )}

          <input
            id="branch-logo-upload"
            type="file"
            className="sr-only"
            accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              e.target.value = '';
              handleSelectFile(f);
            }}
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !selectedFile}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? 'Menyimpan Logo...' : 'Unggah & Terapkan Logo'}
          </button>
        </div>
      </form>
    </section>
  );
}
