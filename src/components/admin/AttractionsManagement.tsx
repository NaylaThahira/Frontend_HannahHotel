'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Check,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi, adminFetch, adminLocation } from '@/lib/admin-api';
import { resolveImageUrl } from '@/lib/api';
import {
  attractionsKey,
  defaultPainanAttractions,
  isValidHttpUrl,
  parseAttractions,
  type AttractionItem,
} from '@/lib/attractions';
import { getBranchBrandName } from '@/lib/branches';

function isGoogleMapsUrl(url: string): boolean {
  if (!isValidHttpUrl(url)) return false;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'maps.app.goo.gl' ||
      (host === 'goo.gl' && parsed.pathname.startsWith('/maps')) ||
      host === 'maps.google.com' ||
      host === 'maps.google.co.id' ||
      ((host === 'www.google.com' ||
        host === 'google.com' ||
        host === 'www.google.co.id' ||
        host === 'google.co.id') &&
        parsed.pathname.startsWith('/maps'))
    );
  } catch {
    return false;
  }
}

export default function AttractionsManagement({
  initialItems = null,
}: {
  initialItems?: AttractionItem[] | null;
}) {
  const location = adminLocation(usePathname());
  const label = location === 'padang' ? 'Padang' : 'Painan';
  const brandName = getBranchBrandName(location === 'padang' ? 'padang' : 'painan', 'short');

  const [items, setItems] = useState<AttractionItem[] | null>(initialItems);
  const [newName, setNewName] = useState('');
  const [newMapsUrl, setNewMapsUrl] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newPreviewNote, setNewPreviewNote] = useState('');
  const [uploadingNew, setUploadingNew] = useState(false);
  const [fetchingNewPreview, setFetchingNewPreview] = useState(false);
  const lastFetchedNewUrlRef = useRef('');

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<AttractionItem>({ name: '', imageUrl: '', mapsUrl: '' });
  const [editPreviewNote, setEditPreviewNote] = useState('');
  const [uploadingEdit, setUploadingEdit] = useState(false);
  const [fetchingEditPreview, setFetchingEditPreview] = useState(false);
  const lastFetchedEditUrlRef = useRef('');

  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (initialItems !== null && version === 0) {
      setItems(initialItems);
      return;
    }
    let active = true;
    const key = attractionsKey(location);
    adminFetch(`${adminApi(location)}/api/settings?keys=${key}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Gagal memuat area akomodasi');
        const settings = await response.json();
        if (active) {
          setItems(
            parseAttractions(settings[key], location === 'painan' ? defaultPainanAttractions : [])
          );
          setMessage('');
          setIsError(false);
        }
      })
      .catch((error) => {
        if (active) {
          setIsError(true);
          setMessage(error.message);
        }
      });
    return () => {
      active = false;
    };
  }, [location, version, initialItems]);

  const requestMapsPreview = useCallback(
    async (mapsUrl: string, fallbackName: string) => {
      const res = await adminFetch(`${adminApi(location)}/api/settings/fetch-maps-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapsUrl: mapsUrl.trim(), name: fallbackName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengambil foto pratinjau dari Google Maps.');
      }
      return data as {
        imageUrl: string;
        placeName: string;
        source: string;
        sourceLabel: string;
      };
    },
    [location]
  );

  const handleFetchNewPreview = useCallback(
    async (urlOverride?: string) => {
      const targetUrl = (urlOverride ?? newMapsUrl).trim();
      if (!isGoogleMapsUrl(targetUrl)) return;
      lastFetchedNewUrlRef.current = targetUrl;
      setFetchingNewPreview(true);
      setNewPreviewNote('Mengambil foto pratinjau dari link Google Maps...');
      setMessage('');
      setIsError(false);
      try {
        const preview = await requestMapsPreview(targetUrl, newName);
        if (preview.imageUrl) {
          setNewImageUrl(preview.imageUrl);
        }
        if (preview.placeName && !newName.trim()) {
          setNewName(preview.placeName);
        }
        setNewPreviewNote(preview.sourceLabel || '');
      } catch (err) {
        setNewPreviewNote('');
        setIsError(true);
        setMessage(err instanceof Error ? err.message : 'Gagal mengambil foto pratinjau.');
      } finally {
        setFetchingNewPreview(false);
      }
    },
    [newMapsUrl, newName, requestMapsPreview]
  );

  const handleFetchEditPreview = useCallback(
    async (urlOverride?: string) => {
      const targetUrl = (urlOverride ?? editDraft.mapsUrl ?? '').trim();
      if (!isGoogleMapsUrl(targetUrl)) return;
      lastFetchedEditUrlRef.current = targetUrl;
      setFetchingEditPreview(true);
      setEditPreviewNote('Mengambil foto pratinjau dari link Google Maps...');
      setMessage('');
      setIsError(false);
      try {
        const preview = await requestMapsPreview(targetUrl, editDraft.name);
        setEditDraft((prev) => ({
          ...prev,
          imageUrl: preview.imageUrl || prev.imageUrl,
          name: prev.name.trim() ? prev.name : preview.placeName || prev.name,
        }));
        setEditPreviewNote(preview.sourceLabel || '');
      } catch (err) {
        setEditPreviewNote('');
        setIsError(true);
        setMessage(err instanceof Error ? err.message : 'Gagal mengambil foto pratinjau.');
      } finally {
        setFetchingEditPreview(false);
      }
    },
    [editDraft.mapsUrl, editDraft.name, requestMapsPreview]
  );

  // Auto-fetch preview when admin fills/pastes a Google Maps URL in Add form
  useEffect(() => {
    const trimmed = newMapsUrl.trim();
    if (!trimmed || !isGoogleMapsUrl(trimmed)) return;
    if (trimmed === lastFetchedNewUrlRef.current) return;
    if (newImageUrl) return;
    const timer = setTimeout(() => {
      handleFetchNewPreview(trimmed);
    }, 650);
    return () => clearTimeout(timer);
  }, [newMapsUrl, newImageUrl, handleFetchNewPreview]);

  // Auto-fetch preview when admin fills/pastes a Google Maps URL in Edit form
  useEffect(() => {
    if (editingIndex === null) return;
    const trimmed = (editDraft.mapsUrl || '').trim();
    if (!trimmed || !isGoogleMapsUrl(trimmed)) return;
    if (trimmed === lastFetchedEditUrlRef.current) return;
    if (editDraft.imageUrl) return;
    const timer = setTimeout(() => {
      handleFetchEditPreview(trimmed);
    }, 650);
    return () => clearTimeout(timer);
  }, [editingIndex, editDraft.mapsUrl, editDraft.imageUrl, handleFetchEditPreview]);

  async function uploadPhoto(file: File): Promise<string | null> {
    if (file.size > 5 * 1024 * 1024) {
      setIsError(true);
      setMessage('Ukuran foto destinasi maksimal 5 MB.');
      return null;
    }
    const form = new FormData();
    form.append('image', file);
    const res = await adminFetch(`${adminApi(location)}/api/settings/upload-attraction-image`, {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal mengunggah foto destinasi');
    }
    return data.imageUrl || null;
  }

  async function handleNewPhotoChange(file: File | null) {
    if (!file) return;
    setUploadingNew(true);
    setMessage('');
    setIsError(false);
    try {
      const url = await uploadPhoto(file);
      if (url) {
        setNewImageUrl(url);
        setNewPreviewNote('Foto diunggah manual');
      }
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : 'Gagal mengunggah foto destinasi');
    } finally {
      setUploadingNew(false);
    }
  }

  async function handleEditPhotoChange(file: File | null) {
    if (!file) return;
    setUploadingEdit(true);
    setMessage('');
    setIsError(false);
    try {
      const url = await uploadPhoto(file);
      if (url) {
        setEditDraft((prev) => ({ ...prev, imageUrl: url }));
        setEditPreviewNote('Foto diunggah manual');
      }
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : 'Gagal mengunggah foto destinasi');
    } finally {
      setUploadingEdit(false);
    }
  }

  function add() {
    const name = newName.trim();
    const mapsUrl = newMapsUrl.trim();
    const imageUrl = newImageUrl.trim();
    if (!name || !items) return;
    if (items.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      setIsError(true);
      setMessage('Destinasi ini sudah ada dalam daftar.');
      return;
    }
    if (items.length >= 50) {
      setIsError(true);
      setMessage('Maksimal 50 area akomodasi per cabang.');
      return;
    }
    if (mapsUrl && !isValidHttpUrl(mapsUrl)) {
      setIsError(true);
      setMessage('Link Google Maps harus diawali http:// atau https://.');
      return;
    }
    setItems([
      ...items,
      {
        name,
        ...(imageUrl ? { imageUrl } : {}),
        ...(mapsUrl ? { mapsUrl } : {}),
      },
    ]);
    setNewName('');
    setNewMapsUrl('');
    setNewImageUrl('');
    setNewPreviewNote('');
    lastFetchedNewUrlRef.current = '';
    setMessage('');
    setIsError(false);
  }

  function startEdit(index: number) {
    if (!items) return;
    const target = items[index];
    setEditingIndex(index);
    setEditDraft({
      name: target.name,
      imageUrl: target.imageUrl || '',
      mapsUrl: target.mapsUrl || '',
    });
    setEditPreviewNote('');
    lastFetchedEditUrlRef.current = target.mapsUrl || '';
    setMessage('');
    setIsError(false);
  }

  function commitEdit() {
    if (editingIndex === null || !items) return;
    const name = editDraft.name.trim();
    const mapsUrl = (editDraft.mapsUrl || '').trim();
    const imageUrl = (editDraft.imageUrl || '').trim();
    if (!name) {
      setIsError(true);
      setMessage('Nama destinasi wajib diisi.');
      return;
    }
    if (
      items.some(
        (item, idx) => idx !== editingIndex && item.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setIsError(true);
      setMessage('Nama destinasi tidak boleh duplikat.');
      return;
    }
    if (mapsUrl && !isValidHttpUrl(mapsUrl)) {
      setIsError(true);
      setMessage('Link Google Maps harus diawali http:// atau https://.');
      return;
    }
    const updated = [...items];
    updated[editingIndex] = {
      name,
      ...(imageUrl ? { imageUrl } : {}),
      ...(mapsUrl ? { mapsUrl } : {}),
    };
    setItems(updated);
    setEditingIndex(null);
    setEditPreviewNote('');
    setMessage('');
    setIsError(false);
  }

  async function save() {
    if (!items) return;
    setSaving(true);
    setMessage('');
    setIsError(false);
    try {
      const response = await adminFetch(`${adminApi(location)}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [attractionsKey(location)]: JSON.stringify(items) }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Gagal menyimpan area akomodasi');
      }
      setMessage(`Area akomodasi & destinasi sekitar ${label} berhasil disimpan.`);
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : 'Gagal menyimpan area akomodasi');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      id="attractions-management"
      className="scroll-mt-24 space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          Area Akomodasi &amp; Destinasi Wisata {brandName}
        </h2>
        <p className="mt-1.5 text-sm text-gray-500">
          Kelola daftar destinasi sekitar cabang {label}. Tempel <strong>Link Google Maps</strong> untuk mengambil foto pratinjau otomatis (atau unggah foto manual).
        </p>
      </div>

      {message && (
        <p
          role="status"
          className={`rounded-lg p-3 text-sm font-medium ${
            isError ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'
          }`}
        >
          {message}
        </p>
      )}

      {items === null ? (
        message ? (
          <button onClick={() => setVersion(version + 1)} className="text-primary underline">
            Coba lagi
          </button>
        ) : (
          <p className="text-sm text-gray-500">Memuat area akomodasi...</p>
        )
      ) : (
        <fieldset disabled={saving} className="space-y-6">
          {/* Form Tambah Destinasi Baru */}
          <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/70 p-4 sm:p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700">
              Tambah Destinasi Baru
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600">
                  Nama Destinasi *
                </label>
                <input
                  aria-label="Nama area akomodasi"
                  value={newName}
                  maxLength={200}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      add();
                    }
                  }}
                  placeholder="Contoh: Pantai Air Manis (otomatis terisi dari link Maps)"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600">
                  Link Google Maps (Auto-Preview Foto)
                </label>
                <div className="flex gap-2">
                  <input
                    aria-label="Link Google Maps destinasi"
                    type="url"
                    value={newMapsUrl}
                    onChange={(e) => setNewMapsUrl(e.target.value)}
                    placeholder="https://maps.app.goo.gl/..."
                    className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleFetchNewPreview()}
                    disabled={fetchingNewPreview || !isGoogleMapsUrl(newMapsUrl)}
                    title="Ambil foto pratinjau otomatis dari link Google Maps"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-primary/30 bg-white px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary hover:text-white disabled:opacity-40"
                  >
                    {fetchingNewPreview ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Sparkles size={14} />
                    )}
                    <span className="hidden sm:inline">Auto Foto</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {fetchingNewPreview ? (
                  <div className="flex size-14 items-center justify-center rounded-lg border border-primary/20 bg-white text-primary">
                    <Loader2 size={20} className="animate-spin" />
                  </div>
                ) : newImageUrl ? (
                  <div className="relative size-14 overflow-hidden rounded-lg border border-gray-200 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveImageUrl(newImageUrl)}
                      alt="Pratinjau foto destinasi"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setNewImageUrl('');
                        setNewPreviewNote('');
                      }}
                      aria-label="Hapus foto pratinjau"
                      className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white hover:bg-red-600"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : null}

                <div className="space-y-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-primary hover:text-primary">
                    <ImagePlus size={16} />
                    <span>
                      {uploadingNew
                        ? 'Mengunggah foto...'
                        : newImageUrl
                          ? 'Ganti Foto Manual'
                          : 'Unggah Foto Manual'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={uploadingNew}
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        e.target.value = '';
                        handleNewPhotoChange(f);
                      }}
                    />
                  </label>
                  {newPreviewNote && (
                    <p className="text-[11px] text-emerald-700">{newPreviewNote}</p>
                  )}
                </div>
              </div>

              <button
                onClick={add}
                type="button"
                disabled={uploadingNew || fetchingNewPreview || !newName.trim()}
                className="rounded-lg border border-primary bg-white px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white disabled:opacity-50"
              >
                + Tambah ke Daftar
              </button>
            </div>
          </div>

          {/* Daftar Destinasi */}
          {items.length === 0 ? (
            <p className="rounded-lg bg-cream p-6 text-sm text-secondary">
              Belum ada area akomodasi untuk cabang {label}.
            </p>
          ) : (
            <ul className="divide-y rounded-xl border border-gray-200">
              {items.map((item, index) => {
                const isEditing = editingIndex === index;
                return (
                  <li key={`${index}-${item.name}`} className="p-4">
                    {isEditing ? (
                      <div className="space-y-3 rounded-lg bg-cream/60 p-3">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-600">
                              Nama Destinasi
                            </label>
                            <input
                              value={editDraft.name}
                              maxLength={200}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, name: e.target.value })
                              }
                              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-gray-600">
                              Link Google Maps (Auto-Preview Foto)
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="url"
                                value={editDraft.mapsUrl || ''}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, mapsUrl: e.target.value })
                                }
                                placeholder="https://maps.app.goo.gl/..."
                                className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                              />
                              <button
                                type="button"
                                onClick={() => handleFetchEditPreview()}
                                disabled={
                                  fetchingEditPreview || !isGoogleMapsUrl(editDraft.mapsUrl || '')
                                }
                                title="Ambil foto pratinjau otomatis dari link Google Maps"
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-primary/30 bg-white px-2.5 py-2 text-xs font-semibold text-primary hover:bg-primary hover:text-white disabled:opacity-40"
                              >
                                {fetchingEditPreview ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Sparkles size={14} />
                                )}
                                <span>Auto Foto</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-3">
                            {fetchingEditPreview ? (
                              <div className="flex size-14 items-center justify-center rounded-lg border border-primary/20 bg-white text-primary">
                                <Loader2 size={18} className="animate-spin" />
                              </div>
                            ) : editDraft.imageUrl ? (
                              <div className="relative size-14 overflow-hidden rounded-lg border border-gray-200 bg-white">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={resolveImageUrl(editDraft.imageUrl)}
                                  alt={editDraft.name}
                                  className="h-full w-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditDraft({ ...editDraft, imageUrl: '' });
                                    setEditPreviewNote('');
                                  }}
                                  className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white hover:bg-red-600"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ) : null}

                            <div className="space-y-1">
                              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-primary hover:text-primary">
                                <ImagePlus size={15} />
                                <span>
                                  {uploadingEdit
                                    ? 'Mengunggah...'
                                    : editDraft.imageUrl
                                      ? 'Ganti Foto Manual'
                                      : 'Tambah Foto Manual'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  className="sr-only"
                                  disabled={uploadingEdit}
                                  onChange={(e) => {
                                    const f = e.target.files?.[0] || null;
                                    e.target.value = '';
                                    handleEditPhotoChange(f);
                                  }}
                                />
                              </label>
                              {editPreviewNote && (
                                <p className="text-[11px] text-emerald-700">{editPreviewNote}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingIndex(null);
                                setEditPreviewNote('');
                              }}
                              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={commitEdit}
                              disabled={uploadingEdit || fetchingEditPreview}
                              className="inline-flex items-center gap-1 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                            >
                              <Check size={14} /> Terapkan
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3.5">
                        {/* Square Thumbnail */}
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveImageUrl(item.imageUrl)}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-orange">
                              <MapPin size={18} />
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">{item.name}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                            {item.imageUrl ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                Foto siap
                              </span>
                            ) : (
                              <span className="text-gray-400">Belum ada foto</span>
                            )}
                            {item.mapsUrl && isValidHttpUrl(item.mapsUrl) ? (
                              <a
                                href={item.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                              >
                                <Link2 size={12} />
                                <span>Cek Google Maps</span>
                                <ExternalLink size={11} />
                              </a>
                            ) : (
                              <span className="text-gray-400">Link Maps belum diisi</span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => startEdit(index)}
                            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-primary"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${item.name}`}
                            onClick={() => {
                              setItems(items.filter((_, itemIndex) => itemIndex !== index));
                              if (editingIndex === index) setEditingIndex(null);
                            }}
                            className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            <p className="text-xs text-gray-500">
              Jangan lupa klik <strong>Simpan Area Akomodasi</strong> setelah menambah, mengedit, atau menghapus destinasi.
            </p>
            <button
              type="button"
              onClick={save}
              disabled={
                saving ||
                uploadingNew ||
                uploadingEdit ||
                fetchingNewPreview ||
                fetchingEditPreview ||
                editingIndex !== null
              }
              className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Area Akomodasi'}
            </button>
          </div>
        </fieldset>
      )}
    </section>
  );
}
