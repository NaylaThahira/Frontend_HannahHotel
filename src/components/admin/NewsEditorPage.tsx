'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Save,
  Send,
  Upload,
  X,
} from 'lucide-react';
import RichTextEditor from '@/components/admin/RichTextEditor';
import { adminApi, adminBase, adminFetch, adminLocation } from '@/lib/admin-api';
import { resolveImageUrl } from '@/lib/api';
import { getBranchBrandName } from '@/lib/branches';
import {
  estimateReadMinutes,
  normalizeNewsContentToHtml,
  slugifyPreview,
  stripHtmlTags,
  type NewsArticle,
} from '@/lib/news';

interface NewsEditorPageProps {
  mode: 'create' | 'edit';
  articleId?: string;
}

function toDateInputValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  const year = safe.getFullYear();
  const month = String(safe.getMonth() + 1).padStart(2, '0');
  const day = String(safe.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatCurrentDateTime(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function NewsEditorPage({ mode, articleId }: NewsEditorPageProps) {
  const pathname = usePathname();
  const router = useRouter();
  const location = adminLocation(pathname);
  const api = adminApi(location);
  const base = adminBase(location);
  const brandName = getBranchBrandName(location === 'padang' ? 'padang' : 'painan', 'short');
  const brandFull = getBranchBrandName(location === 'padang' ? 'padang' : 'painan', 'full');

  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [previewTime, setPreviewTime] = useState<Date>(() => new Date());

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState(`Tim ${brandName}`);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [publishedAt, setPublishedAt] = useState(toDateInputValue());
  const [isPublished, setIsPublished] = useState(true);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState('');
  const [stats, setStats] = useState({ words: 0, characters: 0 });
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setAlert({ type, text });
    setTimeout(() => setAlert(null), 4000);
  };

  // Load article in edit mode
  useEffect(() => {
    if (mode !== 'edit' || !articleId) return;
    let active = true;
    setIsLoading(true);
    setLoadError('');
    adminFetch(`${api}/api/news/manage/${encodeURIComponent(articleId)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Berita tidak ditemukan');
        if (!active) return;
        const article = data as NewsArticle;
        setTitle(article.title || '');
        setAuthor(article.author || `Tim ${brandName}`);
        setExcerpt(article.excerpt || '');
        const normalizedHtml = normalizeNewsContentToHtml(article.content);
        setContent(normalizedHtml);
        setPublishedAt(toDateInputValue(article.publishedAt));
        setIsPublished(article.isPublished !== false);
        setExistingImageUrl(article.imageUrl || null);
        setRemoveImage(false);
        const plain = stripHtmlTags(normalizedHtml);
        const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
        setStats({ words, characters: plain.length });
        setIsDirty(false);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Gagal memuat data berita');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, articleId, api, brandName]);

  // Cleanup object URL
  useEffect(() => {
    return () => {
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  // Warn on accidental page leave with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const handleStatsChange = useCallback((next: { words: number; characters: number }) => {
    setStats(next);
  }, []);

  const handleContentChange = useCallback((html: string) => {
    setContent(html);
    setIsDirty(true);
  }, []);

  const handleSelectFile = (file: File | null) => {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    if (!file) {
      setFilePreviewUrl('');
      setSelectedFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'Ukuran foto sampul maksimal 5 MB.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('error', 'Format foto sampul harus JPG, PNG, atau WEBP.');
      return;
    }
    setFilePreviewUrl(URL.createObjectURL(file));
    setSelectedFile(file);
    setRemoveImage(false);
    setIsDirty(true);
  };

  const handleSave = async (publishTarget: boolean) => {
    const cleanTitle = title.trim();
    const plainBody = stripHtmlTags(content);
    if (!cleanTitle) {
      showToast('error', 'Judul berita wajib diisi.');
      return;
    }
    if (!plainBody) {
      showToast('error', 'Isi berita tidak boleh kosong.');
      return;
    }

    setIsSaving(true);
    try {
      const form = new FormData();
      form.append('location', location);
      form.append('title', cleanTitle);
      form.append('author', author.trim() || `Tim ${brandName}`);
      form.append('excerpt', excerpt.trim());
      form.append('content', content);
      const todayLocal = toDateInputValue();
      const parsedPublishedDate =
        !publishedAt || publishedAt === todayLocal
          ? new Date()
          : new Date(`${publishedAt}T12:00:00`);
      const publishedIso = Number.isNaN(parsedPublishedDate.getTime())
        ? new Date().toISOString()
        : parsedPublishedDate.toISOString();
      form.append('publishedAt', publishedIso);
      form.append('isPublished', String(publishTarget));
      if (removeImage) form.append('removeImage', 'true');
      if (selectedFile) form.append('image', selectedFile);

      const url = mode === 'edit' && articleId ? `${api}/api/news/${articleId}` : `${api}/api/news`;
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const res = await adminFetch(url, { method, body: form });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || 'Gagal menyimpan berita');
      }

      setIsDirty(false);
      setIsPublished(publishTarget);
      showToast(
        'success',
        publishTarget
          ? mode === 'edit'
            ? 'Perubahan berita berhasil disimpan & ditayangkan!'
            : 'Berita berhasil diterbitkan!'
          : 'Berita berhasil disimpan sebagai Draft!'
      );

      // Keep buttons disabled during redirect delay to prevent double-submit
      setTimeout(() => {
        router.push(`${base}/news`);
        router.refresh();
      }, 650);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan berita');
      setIsSaving(false);
    }
  };

  const coverImage =
    filePreviewUrl || (!removeImage && existingImageUrl ? resolveImageUrl(existingImageUrl) : '');
  const slugPreview = slugifyPreview(title) || 'judul-berita-anda';
  const readMinutes = Math.max(1, estimateReadMinutes(content));

  if (isLoading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-gray-200 bg-white">
        <p className="text-sm text-gray-500">Memuat editor berita...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-8 text-center">
        <p className="text-sm font-semibold text-red-700">{loadError}</p>
        <Link
          href={`${base}/news`}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft size={15} />
          Kembali ke Manajemen Berita
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-16">
      {/* Toast Notification */}
      {alert && (
        <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`flex items-center gap-3 rounded-xl px-5 py-3.5 text-white shadow-lg ${
              alert.type === 'error' ? 'bg-red-600' : 'bg-mint-ink'
            }`}
          >
            {alert.type === 'error' ? <X size={18} /> : <Check size={18} />}
            <p className="text-sm font-medium">{alert.text}</p>
            <button
              type="button"
              onClick={() => setAlert(null)}
              className="ml-2 text-white/70 hover:text-white"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`${base}/news`}
            onClick={(e) => {
              if (isDirty && !confirm('Ada perubahan yang belum disimpan. Yakin ingin meninggalkan halaman ini?')) {
                e.preventDefault();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-primary hover:text-primary"
          >
            <ArrowLeft size={14} />
            Daftar Berita
          </Link>
          <span className="h-5 w-px bg-gray-200" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-primary" />
            <h2 className="text-base font-bold text-gray-900">
              {mode === 'edit' ? 'Edit Berita' : `Tulis Berita Baru ${brandName}`}
            </h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            {isPublished ? 'Tayang' : 'Draft'}
          </span>
          <span className="hidden text-xs text-gray-400 tabular-nums sm:inline">
            {stats.words} kata
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setPreviewTime(new Date());
              setIsPreview((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              isPreview
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {isPreview ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{isPreview ? 'Kembali ke Editor' : 'Pratinjau'}</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <Save size={14} />
            <span>Simpan Draft</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
          >
            <Send size={14} />
            <span>
              {isSaving
                ? 'Menyimpan...'
                : mode === 'edit'
                  ? 'Simpan & Tayangkan'
                  : 'Terbitkan Berita'}
            </span>
          </button>
        </div>
      </div>

      {/* Preview Mode vs Full-Page Editor Workspace */}
      {isPreview ? (
        <article className="overflow-hidden rounded-2xl border border-primary/15 bg-cream shadow-sm">
          <div className="border-b border-primary/10 bg-white px-6 py-10 sm:px-12">
            <div className="mx-auto max-w-3xl">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="font-medium text-secondary tabular-nums">
                  {formatCurrentDateTime(previewTime)}
                </span>
              </div>
              <h1 className="mt-4 font-display text-3xl font-semibold leading-tight text-primary sm:text-4xl">
                {title.trim() || 'Judul Berita Belum Diisi'}
              </h1>
              {excerpt.trim() && (
                <p className="mt-4 text-base leading-7 text-secondary">{excerpt.trim()}</p>
              )}
            </div>
          </div>

          {coverImage && (
            <div className="mx-auto max-w-3xl px-6 pt-8 sm:px-12">
              <div className="aspect-[16/9] overflow-hidden rounded-xl border border-primary/10 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverImage} alt={title} className="h-full w-full object-cover" />
              </div>
            </div>
          )}

          <div className="mx-auto max-w-[68ch] px-6 py-10 sm:px-12">
            <div
              className="news-prose"
              dangerouslySetInnerHTML={{
                __html: normalizeNewsContentToHtml(content) || '<p>Belum ada isi berita.</p>',
              }}
            />
          </div>
        </article>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Main Document Column (8 cols) */}
          <div className="space-y-4 lg:col-span-8">
            {/* Document Title Card */}
            <div className="rounded-xl border border-gray-200 bg-white px-6 py-5 shadow-sm sm:px-8">
              <label htmlFor="news-title" className="sr-only">
                Judul Berita
              </label>
              <input
                id="news-title"
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Ketik judul berita di sini..."
                className="w-full border-0 bg-transparent font-display text-2xl font-bold text-gray-900 placeholder:text-gray-300 focus:outline-none sm:text-3xl"
              />
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-xs text-gray-400">
                <span className="truncate">
                  URL Publik:{' '}
                  <code className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-600">
                    /{location}/berita/{slugPreview}
                  </code>
                </span>
                <span className="tabular-nums">{title.length}/200</span>
              </div>
            </div>

            {/* Rich Text Editor (Google Docs / Word style) */}
            <RichTextEditor
              value={content}
              onChange={handleContentChange}
              onStatsChange={handleStatsChange}
            />
          </div>

          {/* Right Publishing Settings Sidebar (4 cols) */}
          <aside className="space-y-5 lg:sticky lg:top-20 lg:col-span-4">
            {/* Cover Image Card */}
            <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900">Foto Sampul Berita</h3>

              {coverImage && (
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImage}
                    alt="Pratinjau foto sampul"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectFile(null);
                      setRemoveImage(true);
                      setIsDirty(true);
                    }}
                    className="absolute right-2 top-2 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-600"
                  >
                    Hapus Foto
                  </button>
                </div>
              )}

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 px-4 py-6 text-center transition hover:border-primary/50 hover:bg-gray-50">
                <Upload className="mb-2 size-6 text-gray-400" />
                <span className="text-xs font-semibold text-primary">
                  {coverImage ? 'Ganti Foto Sampul' : 'Unggah Foto Sampul'}
                </span>
                <span className="mt-1 text-[11px] text-gray-500">
                  JPG, PNG, WEBP (Maks. 5 MB, rasio 16:10)
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    e.target.value = '';
                    handleSelectFile(f);
                  }}
                />
              </label>
            </div>

            {/* Metadata Card */}
            <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900">Pengaturan Publikasi</h3>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                  Tanggal Publikasi
                </label>
                <input
                  type="date"
                  value={publishedAt}
                  onChange={(e) => {
                    setPublishedAt(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">Penulis</label>
                <input
                  type="text"
                  maxLength={100}
                  value={author}
                  onChange={(e) => {
                    setAuthor(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-600">
                    Ringkasan Singkat (Opsional)
                  </label>
                  <span className="text-[11px] text-gray-400 tabular-nums">
                    {excerpt.length}/500
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Kosongkan untuk otomatis mengambil kalimat awal dari isi berita..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs leading-5 focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
