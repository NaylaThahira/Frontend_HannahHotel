'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Check,
  ExternalLink,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi, adminBase, adminFetch, adminLocation } from '@/lib/admin-api';
import { resolveImageUrl } from '@/lib/api';
import { getBranchBrandName } from '@/lib/branches';
import { formatNewsDate, type NewsArticle } from '@/lib/news';

export default function NewsManagementPage() {
  const pathname = usePathname();
  const location = adminLocation(pathname);
  const api = adminApi(location);
  const base = adminBase(location);
  const label = location === 'padang' ? 'Padang' : 'Painan';
  const brandName = getBranchBrandName(location === 'padang' ? 'padang' : 'painan', 'short');
  const subtitleKey = location === 'padang' ? 'news_subtitle_padang' : 'news_subtitle';

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newsSubtitle, setNewsSubtitle] = useState('');
  const [isSavingSubtitle, setIsSavingSubtitle] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setAlert({ type, text });
    setTimeout(() => setAlert(null), 3500);
  };

  const fetchArticles = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch(`${api}/api/news/manage`);
      const data = await res.json();
      setArticles(Array.isArray(data) ? data : []);
    } catch {
      setArticles([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    Promise.all([
      adminFetch(`${api}/api/news/manage`).then((r) => r.json()).catch(() => []),
      adminFetch(`${api}/api/settings?keys=${subtitleKey}`).then((r) => r.json()).catch(() => ({})),
    ]).then(([newsData, settingsData]) => {
      if (!active) return;
      setArticles(Array.isArray(newsData) ? newsData : []);
      setNewsSubtitle(settingsData?.[subtitleKey] || '');
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [api, subtitleKey]);

  const handleSaveSubtitle = async () => {
    setIsSavingSubtitle(true);
    try {
      const res = await adminFetch(`${api}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [subtitleKey]: newsSubtitle }),
      });
      if (!res.ok) throw new Error();
      showToast('success', 'Subtitle halaman berita berhasil disimpan!');
    } catch {
      showToast('error', 'Gagal menyimpan subtitle halaman berita.');
    } finally {
      setIsSavingSubtitle(false);
    }
  };

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDelete = async (article: NewsArticle) => {
    if (deletingId !== null) return;
    if (!confirm(`Hapus berita "${article.title}" secara permanen?`)) return;
    setDeletingId(article.id);
    try {
      const res = await adminFetch(`${api}/api/news/${article.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Gagal menghapus berita');
      showToast('success', 'Berita berhasil dihapus.');
      fetchArticles();
    } catch {
      showToast('error', 'Gagal menghapus berita.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="relative space-y-6">
      {/* Toast Alert */}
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
              onClick={() => setAlert(null)}
              className="ml-2 text-white/70 transition-colors hover:text-white"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Manajemen Berita {brandName}</h2>
          <p className="mt-1 text-sm text-gray-500">
            Kelola berita &amp; pengumuman cabang {label}. {articles.length} artikel terdaftar (4 berita terbaru yang tayang tampil di bagian bawah Beranda).
          </p>
        </div>
        <Link
          href={`${base}/news/create`}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary/90"
        >
          <Plus size={18} />
          Tulis Berita Baru
        </Link>
      </div>

      {/* Subtitle Setting */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-gray-900">Pengaturan Halaman Berita</h3>
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-gray-600">
            Deskripsi Singkat (Subtitle Halaman Berita)
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <textarea
              rows={2}
              value={newsSubtitle}
              onChange={(e) => setNewsSubtitle(e.target.value)}
              className="flex-1 rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder={`Informasi resmi, promo menginap, kegiatan terbaru, serta rekomendasi wisata sekitar ${brandName}...`}
            />
            <button
              onClick={handleSaveSubtitle}
              disabled={isSavingSubtitle}
              className="h-fit shrink-0 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
            >
              {isSavingSubtitle ? 'Menyimpan...' : 'Simpan Subtitle'}
            </button>
          </div>
        </div>
      </div>

      {/* Articles List */}
      {isLoading ? (
        <div className="py-12 text-center text-sm text-gray-500">Memuat daftar berita...</div>
      ) : articles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <Newspaper className="mx-auto size-10 text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-700">
            Belum ada berita untuk cabang {label}.
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Klik tombol &quot;Tulis Berita Baru&quot; untuk membuka halaman editor berita.
          </p>
          <Link
            href={`${base}/news/create`}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
          >
            <Plus size={15} />
            Tulis Berita Pertama
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <ul className="divide-y divide-gray-100">
            {articles.map((article) => (
              <li
                key={article.id}
                className="flex flex-col gap-4 p-4 transition hover:bg-gray-50/70 sm:flex-row sm:items-center sm:p-5"
              >
                {/* Thumbnail */}
                <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100 sm:h-20 sm:w-32">
                  {article.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveImageUrl(article.imageUrl)}
                      alt={article.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-300">
                      <Newspaper size={24} />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        article.isPublished !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {article.isPublished !== false ? 'Tayang' : 'Draft'}
                    </span>
                    <span className="text-xs text-gray-400">
                      {formatNewsDate(article.publishedAt)}
                    </span>
                  </div>
                  <h4 className="mt-1.5 line-clamp-1 text-base font-bold text-gray-900">
                    {article.title}
                  </h4>
                  {article.excerpt && (
                    <p className="mt-1 line-clamp-1 text-xs text-gray-500">{article.excerpt}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  {article.isPublished !== false && (
                    <Link
                      href={`/${location}/berita/${article.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:border-primary hover:text-primary"
                      title="Lihat di halaman publik"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      Lihat
                    </Link>
                  )}
                  <Link
                    href={`${base}/news/${article.id}/edit`}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-100"
                  >
                    <Pencil size={13} aria-hidden="true" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === article.id}
                    onClick={() => handleDelete(article)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    {deletingId === article.id ? 'Menghapus...' : 'Hapus'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
