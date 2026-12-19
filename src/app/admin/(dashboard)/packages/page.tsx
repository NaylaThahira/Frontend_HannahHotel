"use client";

import BranchLocationField from '@/components/BranchLocationField';
import HannahSelect from '@/components/ui/HannahSelect';
import { usePathname } from 'next/navigation';
import { adminApi, adminLocation, adminFetch } from '@/lib/admin-api';
import { resolveImageUrl } from '@/lib/api';
import {
  type CategorySalesCopy,
  type CategorySalesCopyOverrides,
  DEFAULT_PACKAGE_CATEGORY,
  formatIndonesianCurrencyDisplay,
  getCategorySalesCopy,
  parseCategoryCopyOverrides,
} from '@/lib/package-category-copy';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Check, Edit2, FileEdit, Plus, RotateCcw, Tag, Trash2, Upload, X } from "lucide-react";

type HotelPackage = {
  id: number;
  name: string;
  category?: string;
  price?: string;
  description: string;
  included: string[];
  imageUrl: string;
  location: string;
};

type FormDataState = {
  location: string;
  name: string;
  categoryChoice: string;
  customCategory: string;
  priceDigits: string;
  priceUnit: string;
  customPriceUnit: string;
  description: string;
  included: string[];
};

type NoticeState = {
  message: string;
  type: "success" | "error";
};

const PRICE_UNIT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "/ orang", label: "/ orang" },
  { value: "nett / orang", label: "nett / orang" },
  { value: "/ pax", label: "/ pax" },
  { value: "/ malam", label: "/ malam" },
  { value: "nett / malam", label: "nett / malam" },
  { value: "/ hari", label: "/ hari" },
  { value: "/ jam", label: "/ jam" },
  { value: "/ paket", label: "/ paket" },
  { value: "nett / paket", label: "nett / paket" },
  { value: "/ acara", label: "/ acara" },
  { value: "", label: "Tanpa satuan" },
  { value: "__custom__", label: "Kustom..." },
];

const PACKAGE_CATEGORY_PRESETS = [
  "Arisan & Kumpul Keluarga",
  "Ruang Rapat & Seminar",
  "Pernikahan & Acara",
  "Olahraga & Kebugaran",
  "Paket Menginap & Keluarga",
  "Makan & Kafe",
  "Promo Spesial",
  DEFAULT_PACKAGE_CATEGORY,
];

function normalizeCategoryName(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed || trimmed === "Umum") return DEFAULT_PACKAGE_CATEGORY;
  return trimmed;
}

function sanitizeDigits(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/^0+(?=\d)/, "");
}

function formatRupiahAmount(rawDigits: string): string {
  const digits = sanitizeDigits(rawDigits);
  if (!digits) return "";
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp${formatted}`;
}

function composePackagePrice(digits: string, unit: string, customUnit: string): string {
  const formatted = formatRupiahAmount(digits);
  if (!formatted) return "";
  const effectiveUnit = unit === "__custom__" ? customUnit.trim() : unit;
  return effectiveUnit ? `${formatted} ${effectiveUnit}` : formatted;
}

function parsePackagePrice(rawPrice?: string): {
  priceDigits: string;
  priceUnit: string;
  customPriceUnit: string;
} {
  const trimmed = (rawPrice || "").trim();
  if (!trimmed) {
    return { priceDigits: "", priceUnit: "/ orang", customPriceUnit: "" };
  }

  const match = trimmed.match(/^(?:(?:rp\.?|idr)\s*)?([\d.,]+)(?:\s*(.*))?$/i);
  if (!match) {
    return { priceDigits: "", priceUnit: "__custom__", customPriceUnit: trimmed };
  }

  const digits = sanitizeDigits(match[1] || "");
  const remainder = (match[2] || "").trim();
  if (!remainder) {
    return { priceDigits: digits, priceUnit: "", customPriceUnit: "" };
  }

  const matchedPreset = PRICE_UNIT_OPTIONS.find(
    (opt) => opt.value && opt.value !== "__custom__" && opt.value.toLowerCase() === remainder.toLowerCase(),
  );
  if (matchedPreset) {
    return { priceDigits: digits, priceUnit: matchedPreset.value, customPriceUnit: "" };
  }

  return { priceDigits: digits, priceUnit: "__custom__", customPriceUnit: remainder };
}

const emptyForm: FormDataState = {
  location: "painan",
  name: "",
  categoryChoice: "Arisan & Gathering",
  customCategory: "",
  priceDigits: "",
  priceUnit: "/ orang",
  customPriceUnit: "",
  description: "",
  included: [],
};

const imageSrc = (value: string) => resolveImageUrl(value);

export default function PackageManagementPage() {
  const location = adminLocation(usePathname());
  const branchLabel = location === "padang" ? "Padang" : "Painan";
  const copySettingKey = location === "padang" ? "package_category_copy_padang_json" : "package_category_copy_json";
  const api = adminApi(location);
  const [items, setItems] = useState<HotelPackage[]>([]);
  const [editing, setEditing] = useState<HotelPackage | null>(null);
  const [form, setForm] = useState<FormDataState>(emptyForm);
  const [newIncluded, setNewIncluded] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeletingPackage, setIsDeletingPackage] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [copyModalInitialCat, setCopyModalInitialCat] = useState<string | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryOverrides, setCategoryOverrides] = useState<CategorySalesCopyOverrides>({});
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("ALL");
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((message: string, type: "success" | "error" = "success") => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    setNotice({ message, type });
    noticeTimerRef.current = setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 3000);
  }, []);

  const dismissNotice = useCallback(() => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setNotice(null);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(PACKAGE_CATEGORY_PRESETS);
    for (const item of items) {
      set.add(normalizeCategoryName(item.category));
    }
    return Array.from(set);
  }, [items]);

  const existingItemCategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      set.add(normalizeCategoryName(item.category));
    }
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategoryFilter === "ALL") return items;
    return items.filter((item) => normalizeCategoryName(item.category) === selectedCategoryFilter);
  }, [items, selectedCategoryFilter]);

  const load = async () => {
    const res = await adminFetch(`${api}/api/packages/manage`);
    const data = await res.json();
    setItems(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch(`${api}/api/packages/manage`).then((r) => r.json()),
      adminFetch(`${api}/api/settings?keys=${copySettingKey}`).then((r) =>
        r.ok ? (r.json() as Promise<Record<string, string>>) : Promise.resolve({} as Record<string, string>),
      ),
    ])
      .then(([pkgData, settingsData]) => {
        if (!active) return;
        setItems(Array.isArray(pkgData) ? pkgData : []);
        setCategoryOverrides(parseCategoryCopyOverrides(settingsData?.[copySettingKey]));
      })
      .catch(() => {
        if (active) showNotice("Gagal memuat data paket", "error");
      });
    return () => {
      active = false;
    };
  }, [api, copySettingKey, showNotice]);

  const saveCategoryOverrides = async (nextOverrides: CategorySalesCopyOverrides) => {
    const res = await adminFetch(`${api}/api/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        [copySettingKey]: JSON.stringify(nextOverrides),
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      showNotice(body.error || "Gagal menyimpan konten kategori", "error");
      return false;
    }
    setCategoryOverrides(nextOverrides);
    showNotice("Konten kategori berhasil disimpan", "success");
    return true;
  };

  const renameCategory = async (oldCategory: string, newCategory: string) => {
    const res = await adminFetch(`${api}/api/packages/categories/rename`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oldCategory, newCategory }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      showNotice(body.error || "Gagal mengubah nama kategori", "error");
      return false;
    }
    if (body.categoryOverrides && typeof body.categoryOverrides === "object") {
      setCategoryOverrides(body.categoryOverrides);
    }
    if (selectedCategoryFilter === oldCategory) {
      setSelectedCategoryFilter(newCategory);
    }
    await load();
    showNotice(body.message || `Kategori diubah menjadi "${newCategory}"`, "success");
    return true;
  };

  const deleteCategory = async (category: string) => {
    const res = await adminFetch(`${api}/api/packages/categories`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, fallbackCategory: DEFAULT_PACKAGE_CATEGORY }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      showNotice(body.error || "Gagal menghapus kategori", "error");
      return false;
    }
    if (body.categoryOverrides && typeof body.categoryOverrides === "object") {
      setCategoryOverrides(body.categoryOverrides);
    }
    if (selectedCategoryFilter === category) {
      setSelectedCategoryFilter("ALL");
    }
    await load();
    showNotice(body.message || `Kategori "${category}" berhasil dihapus`, "success");
    return true;
  };

  const open = (item: HotelPackage | null = null) => {
    setIsModalOpen(true);
    setEditing(item);
    if (item) {
      const parsedPrice = parsePackagePrice(item.price);
      const itemCategory = normalizeCategoryName(item.category);
      const inPreset = availableCategories.includes(itemCategory);
      setForm({
        name: item.name || "",
        categoryChoice: inPreset ? itemCategory : "__custom__",
        customCategory: inPreset ? "" : itemCategory,
        priceDigits: parsedPrice.priceDigits,
        priceUnit: parsedPrice.priceUnit,
        customPriceUnit: parsedPrice.customPriceUnit,
        description: item.description || "",
        included: Array.isArray(item.included) ? item.included : [],
        location: item.location || location,
      });
    } else {
      setForm({ ...emptyForm, location });
    }
    setNewIncluded("");
    setFile(null);
    setPreview(null);
  };

  const openStateReset = () => {
    setEditing(null);
    setForm({ ...emptyForm, location });
    setNewIncluded("");
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  };

  const close = () => {
    setIsModalOpen(false);
    openStateReset();
  };

  const addIncluded = () => {
    const value = newIncluded.trim();
    if (value) {
      setForm({ ...form, included: [...form.included, value] });
      setNewIncluded("");
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (file && (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      showNotice("Gambar paket harus JPG, PNG, atau WEBP maksimal 5 MB", "error");
      return;
    }
    setIsSubmitting(true);
    try {
      const resolvedCategory =
        form.categoryChoice === "__custom__"
          ? normalizeCategoryName(form.customCategory)
          : normalizeCategoryName(form.categoryChoice);
      const composedPrice = composePackagePrice(form.priceDigits, form.priceUnit, form.customPriceUnit);

      const data = new FormData();
      data.append("location", location);
      data.append("name", form.name);
      data.append("category", resolvedCategory);
      data.append("price", composedPrice);
      data.append("description", form.description);
      data.append("included", JSON.stringify(form.included));
      if (file) data.append("image", file);
      const res = await adminFetch(editing ? `${api}/api/packages/${editing.id}` : `${api}/api/packages`, {
        method: editing ? "PUT" : "POST",
        body: data,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        showNotice(body.error || "Gagal menyimpan paket", "error");
        return;
      }
      close();
      await load();
      showNotice("Paket berhasil disimpan", "success");
    } catch {
      showNotice("Gagal menyimpan paket", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const remove = async () => {
    if (!deleting || isDeletingPackage) return;
    setIsDeletingPackage(true);
    try {
      const res = await adminFetch(`${api}/api/packages/${deleting}`, { method: "DELETE" });
      if (res.ok) {
        await load();
        showNotice("Paket berhasil dihapus", "success");
      } else {
        showNotice("Gagal menghapus paket", "error");
      }
    } catch {
      showNotice("Gagal menghapus paket", "error");
    } finally {
      setIsDeletingPackage(false);
      setDeleting(null);
    }
  };

  return (
    <div className="relative space-y-6">
      {notice && (
        <div
          role="status"
          aria-live="polite"
          data-testid="package-toast"
          className={`fixed right-6 top-6 z-[60] flex items-center rounded-lg px-5 py-3 text-sm font-medium text-white shadow-lg transition-all ${
            notice.type === "error" ? "bg-red-600" : "bg-primary"
          }`}
        >
          <span>{notice.message}</span>
          <button type="button" aria-label="Tutup notifikasi" className="ml-4" onClick={dismissNotice}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Manajemen Paket {branchLabel}
          </h2>
          <p className="text-sm text-gray-500">
            Kelola kategori paket, konten editorial per kategori, tarif otomatis, dan fasilitas paket.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            data-testid="open-category-manager-modal"
            className="inline-flex items-center justify-center gap-2 rounded-md border border-primary/30 bg-white px-4 py-2 text-sm font-medium text-primary shadow-sm transition-colors hover:border-primary hover:bg-primary/5"
          >
            <Tag size={16} />
            Kelola Kategori
          </button>
          <button
            type="button"
            onClick={() => {
              setCopyModalInitialCat(null);
              setIsCopyModalOpen(true);
            }}
            data-testid="open-category-copy-modal"
            className="inline-flex items-center justify-center gap-2 rounded-md border border-primary/30 bg-white px-4 py-2 text-sm font-medium text-primary shadow-sm transition-colors hover:border-primary hover:bg-primary/5"
          >
            <FileEdit size={17} />
            Edit Konten Kategori
          </button>
          <button
            type="button"
            onClick={() => open()}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90"
          >
            <Plus size={18} />
            Tambah Paket
          </button>
        </div>
      </div>

      {existingItemCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategoryFilter === "ALL"
                ? "bg-primary text-white shadow-sm"
                : "border border-gray-200 bg-white text-gray-600 hover:border-primary/40 hover:text-primary"
            }`}
          >
            Semua ({items.length})
          </button>
          {existingItemCategories.map((cat) => {
            const count = items.filter((item) => normalizeCategoryName(item.category) === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategoryFilter === cat
                    ? "bg-primary text-white shadow-sm"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-primary/40 hover:text-primary"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Foto</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Nama Paket</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Kategori</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Harga</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Deskripsi</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="relative flex h-14 w-20 items-center justify-center overflow-hidden rounded-md bg-[#e8f5ee]">
                      {item.imageUrl ? (
                        <Image src={imageSrc(item.imageUrl)} alt={item.name} fill sizes="80px" className="object-cover" />
                      ) : (
                        <Check className="text-primary" />
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">{item.name}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <span className="inline-flex items-center gap-1 rounded-full border border-orange/30 bg-orange/10 px-3 py-1 text-xs font-semibold text-orange-ink">
                      <Tag size={12} />
                      {normalizeCategoryName(item.category)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    {item.price ? (
                      <span className="inline-flex rounded-full bg-mint/25 px-3 py-1 text-xs font-semibold text-primary">
                        {formatIndonesianCurrencyDisplay(item.price)}
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="max-w-md truncate px-6 py-4 text-sm text-gray-500">{item.description}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    <button title="Edit" onClick={() => open(item)} className="mr-3 text-orange hover:text-orange-ink">
                      <Edit2 size={18} />
                    </button>
                    <button title="Hapus" onClick={() => setDeleting(item.id)} className="text-red-500 hover:text-red-700">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">
                    Belum ada data paket.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PackageModal
        ownLocation={location}
        isOpen={isModalOpen}
        editing={editing}
        form={form}
        setForm={setForm}
        availableCategories={availableCategories}
        newIncluded={newIncluded}
        setNewIncluded={setNewIncluded}
        addIncluded={addIncluded}
        file={file}
        setFile={setFile}
        preview={preview}
        setPreview={setPreview}
        onClose={close}
        onSubmit={submit}
        isSubmitting={isSubmitting}
      />

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        branchLabel={branchLabel}
        items={items}
        categories={existingItemCategories}
        onClose={() => setIsCategoryModalOpen(false)}
        onRename={renameCategory}
        onDelete={deleteCategory}
        onEditCopy={(cat) => {
          setIsCategoryModalOpen(false);
          setCopyModalInitialCat(cat);
          setIsCopyModalOpen(true);
        }}
      />

      <CategoryCopyModal
        isOpen={isCopyModalOpen}
        branchLabel={branchLabel}
        initialCategory={copyModalInitialCat}
        categories={existingItemCategories.length > 0 ? existingItemCategories : [DEFAULT_PACKAGE_CATEGORY]}
        overrides={categoryOverrides}
        onClose={() => setIsCopyModalOpen(false)}
        onSave={saveCategoryOverrides}
        onRename={renameCategory}
      />

      {deleting && (
        <div role="dialog" aria-modal="true" aria-labelledby="delete-pkg-title" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 text-center">
            <Trash2 className="mx-auto mb-4 text-red-600" size={40} aria-hidden="true" />
            <h3 id="delete-pkg-title" className="text-xl font-bold">Hapus Paket?</h3>
            <p className="my-5 text-sm text-gray-500">Data paket dan fotonya akan dihapus.</p>
            <button type="button" disabled={isDeletingPackage} onClick={() => setDeleting(null)} className="mr-3 rounded-md px-4 py-2 text-sm disabled:opacity-50">
              Batal
            </button>
            <button type="button" disabled={isDeletingPackage} onClick={remove} className="rounded-md bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50">
              {isDeletingPackage ? "Menghapus..." : "Ya, Hapus"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryManagerModal({
  isOpen,
  branchLabel,
  items,
  categories,
  onClose,
  onRename,
  onDelete,
  onEditCopy,
}: {
  isOpen: boolean;
  branchLabel: string;
  items: HotelPackage[];
  categories: string[];
  onClose: () => void;
  onRename: (oldCategory: string, newCategory: string) => Promise<boolean>;
  onDelete: (category: string) => Promise<boolean>;
  onEditCopy: (category: string) => void;
}) {
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [busyCat, setBusyCat] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setEditingCat(null);
      setDraftName("");
      setBusyCat(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const startRename = (cat: string) => {
    setEditingCat(cat);
    setDraftName(cat);
  };

  const commitRename = async (oldCat: string) => {
    const trimmed = draftName.trim();
    if (!trimmed || trimmed === oldCat) {
      setEditingCat(null);
      return;
    }
    setBusyCat(oldCat);
    const ok = await onRename(oldCat, trimmed);
    setBusyCat(null);
    if (ok) {
      setEditingCat(null);
      setDraftName("");
    }
  };

  const handleDelete = async (cat: string, count: number) => {
    if (
      !confirm(
        `Hapus kategori "${cat}"? ${count} paket di dalamnya tidak akan hilang, melainkan dipindahkan ke "${DEFAULT_PACKAGE_CATEGORY}".`
      )
    ) {
      return;
    }
    setBusyCat(cat);
    await onDelete(cat);
    setBusyCat(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      data-testid="category-manager-modal"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              Kelola Kategori Paket ({branchLabel})
            </h3>
            <p className="text-xs text-gray-500">
              Ubah nama kategori sekaligus untuk seluruh paket di dalamnya, atau hapus kategori (paket otomatis dipindahkan ke {DEFAULT_PACKAGE_CATEGORY}).
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {categories.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
              Belum ada kategori paket di cabang {branchLabel}. Tambah paket terlebih dahulu untuk membuat kategori.
            </p>
          ) : (
            <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
              {categories.map((cat) => {
                const count = items.filter((it) => normalizeCategoryName(it.category) === cat).length;
                const isRowEditing = editingCat === cat;
                const isBusy = busyCat === cat;
                const isDefaultCat = cat === DEFAULT_PACKAGE_CATEGORY;

                return (
                  <li key={cat} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    {isRowEditing ? (
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <input
                          type="text"
                          maxLength={80}
                          value={draftName}
                          disabled={isBusy}
                          autoFocus
                          onChange={(e) => setDraftName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commitRename(cat);
                            } else if (e.key === "Escape") {
                              setEditingCat(null);
                            }
                          }}
                          className="min-w-[180px] flex-1 rounded-md border border-primary px-3 py-1.5 text-sm font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <button
                          type="button"
                          disabled={isBusy || !draftName.trim() || draftName.trim() === cat}
                          onClick={() => commitRename(cat)}
                          className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                        >
                          <Check size={14} />
                          {isBusy ? "Menyimpan..." : "Simpan"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setEditingCat(null)}
                          className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange/30 bg-orange/10 px-3 py-1 text-xs font-semibold text-orange-ink">
                            <Tag size={12} />
                            {cat}
                          </span>
                          <span className="text-xs text-gray-500">{count} paket</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startRename(cat)}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-primary hover:text-primary"
                          >
                            <Edit2 size={13} />
                            Ubah Nama
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onEditCopy(cat)}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-primary hover:text-primary"
                          >
                            <FileEdit size={13} />
                            Edit Konten
                          </button>
                          {!isDefaultCat && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(cat, count)}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
                            >
                              <Trash2 size={13} />
                              Hapus
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex justify-end border-t px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function CategoryCopyModal({
  isOpen,
  branchLabel,
  initialCategory,
  categories,
  overrides,
  onClose,
  onSave,
  onRename,
}: {
  isOpen: boolean;
  branchLabel: string;
  initialCategory?: string | null;
  categories: string[];
  overrides: CategorySalesCopyOverrides;
  onClose: () => void;
  onSave: (nextOverrides: CategorySalesCopyOverrides) => Promise<boolean>;
  onRename: (oldCategory: string, newCategory: string) => Promise<boolean>;
}) {
  const [selectedCat, setSelectedCat] = useState<string>(initialCategory || categories[0] || "Meeting & MICE");
  const [renameValue, setRenameValue] = useState<string>(initialCategory || categories[0] || "Meeting & MICE");
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState<CategorySalesCopy>(() =>
    getCategorySalesCopy(initialCategory || categories[0] || "Meeting & MICE", branchLabel, overrides),
  );
  const [newHighlight, setNewHighlight] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const targetCat =
      (initialCategory && categories.includes(initialCategory) ? initialCategory : null) ||
      categories[0] ||
      "Meeting & MICE";
    setSelectedCat(targetCat);
    setRenameValue(targetCat);
    setDraft(getCategorySalesCopy(targetCat, branchLabel, overrides));
    setNewHighlight("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialCategory]);

  if (!isOpen) return null;

  const handleSelectCategory = (cat: string) => {
    setSelectedCat(cat);
    setRenameValue(cat);
    setDraft(getCategorySalesCopy(cat, branchLabel, overrides));
    setNewHighlight("");
  };

  const handleInlineRename = async () => {
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === selectedCat) return;
    setRenaming(true);
    const ok = await onRename(selectedCat, trimmed);
    setRenaming(false);
    if (ok) {
      setSelectedCat(trimmed);
      setRenameValue(trimmed);
    }
  };

  const handleResetDefault = () => {
    setDraft(getCategorySalesCopy(selectedCat, branchLabel, {}));
  };

  const handleAddHighlight = () => {
    const val = newHighlight.trim();
    if (!val) return;
    setDraft({
      ...draft,
      experienceHighlights: [...draft.experienceHighlights, val],
    });
    setNewHighlight("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const nextOverrides: CategorySalesCopyOverrides = {
      ...overrides,
      [selectedCat]: {
        experienceTitle: draft.experienceTitle,
        experienceNarrative: draft.experienceNarrative,
        experienceHighlights: draft.experienceHighlights,
        serviceEyebrow: draft.serviceEyebrow,
        serviceTitle: draft.serviceTitle,
        serviceBody: draft.serviceBody,
      },
    };
    const ok = await onSave(nextOverrides);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      data-testid="category-copy-modal"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              Edit Konten Editorial per Kategori ({branchLabel})
            </h3>
            <p className="text-xs text-gray-500">
              Sesuaikan teks sorotan pengalaman, poin keunggulan, dan kartu pendampingan di halaman publik.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 overflow-y-auto p-6">
          <div className="space-y-3 rounded-lg border border-primary/15 bg-[#f4f9f6] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-primary">
                  Pilih Kategori yang Ingin Diedit
                </label>
                <HannahSelect
                  ariaLabel="Pilih Kategori Konten"
                  value={selectedCat}
                  onChange={handleSelectCategory}
                  options={categories.map((cat) => ({ value: cat, label: cat }))}
                />
              </div>
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 self-start rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 sm:self-end"
              >
                <RotateCcw size={14} />
                Reset ke Rekomendasi Default
              </button>
            </div>

            <div className="border-t border-primary/10 pt-3">
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                Ubah Nama Kategori (berlaku untuk semua paket dalam kategori ini)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={renameValue}
                  disabled={renaming}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="min-w-[200px] flex-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={handleInlineRename}
                  disabled={renaming || !renameValue.trim() || renameValue.trim() === selectedCat}
                  className="rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-45"
                >
                  {renaming ? "Mengubah..." : "Simpan Nama Kategori"}
                </button>
              </div>
            </div>
          </div>

          {/* Blok Kiri: Standar Pertemuan Profesional / Sorotan Pengalaman */}
          <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              1. Bagian Sorotan Kiri (Contoh: Standar Pertemuan Profesional)
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Judul Sorotan Kiri</label>
              <input
                required
                aria-label="Judul Sorotan Kiri"
                value={draft.experienceTitle}
                onChange={(e) => setDraft({ ...draft, experienceTitle: e.target.value })}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Paragraf Penjelasan Sorotan Kiri</label>
              <textarea
                rows={3}
                required
                aria-label="Paragraf Penjelasan Sorotan Kiri"
                value={draft.experienceNarrative}
                onChange={(e) => setDraft({ ...draft, experienceNarrative: e.target.value })}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Poin-Poin Keunggulan (Bullet Points)
              </label>
              <div className="flex gap-2">
                <input
                  value={newHighlight}
                  onChange={(e) => setNewHighlight(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddHighlight();
                    }
                  }}
                  placeholder="Tambah poin keunggulan baru..."
                  className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddHighlight}
                  className="rounded-md border border-primary bg-white px-3 text-xs font-semibold text-primary hover:bg-primary hover:text-white"
                >
                  Tambah Poin
                </button>
              </div>
              <ul className="mt-2.5 space-y-2">
                {draft.experienceHighlights.map((point, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <input
                      value={point}
                      onChange={(e) => {
                        const copy = [...draft.experienceHighlights];
                        copy[idx] = e.target.value;
                        setDraft({ ...draft, experienceHighlights: copy });
                      }}
                      className="min-w-0 flex-1 rounded border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          experienceHighlights: draft.experienceHighlights.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-red-500 hover:text-red-700"
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Blok Kanan: Pendampingan Acara Korporasi / Layanan Personal */}
          <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-ink">
              2. Bagian Kartu Kanan (Contoh: Pendampingan Acara Korporasi)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Label Kecil Kartu Kanan</label>
                <input
                  required
                  aria-label="Label Kecil Kartu Kanan"
                  value={draft.serviceEyebrow}
                  onChange={(e) => setDraft({ ...draft, serviceEyebrow: e.target.value })}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Judul Kartu Kanan</label>
                <input
                  required
                  aria-label="Judul Kartu Kanan"
                  value={draft.serviceTitle}
                  onChange={(e) => setDraft({ ...draft, serviceTitle: e.target.value })}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">Deskripsi Kartu Kanan</label>
              <textarea
                rows={3}
                required
                aria-label="Deskripsi Kartu Kanan"
                value={draft.serviceBody}
                onChange={(e) => setDraft({ ...draft, serviceBody: e.target.value })}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="save-category-copy-btn"
              className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Konten Kategori"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PackageModal({
  ownLocation,
  isOpen,
  editing,
  form,
  setForm,
  availableCategories,
  newIncluded,
  setNewIncluded,
  addIncluded,
  file,
  setFile,
  preview,
  setPreview,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  ownLocation: string;
  isOpen: boolean;
  editing: HotelPackage | null;
  form: FormDataState;
  setForm: (value: FormDataState) => void;
  availableCategories: string[];
  newIncluded: string;
  setNewIncluded: (value: string) => void;
  addIncluded: () => void;
  file: File | null;
  setFile: (value: File | null) => void;
  preview: string | null;
  setPreview: (value: string | null) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
  isSubmitting: boolean;
}) {
  if (!isOpen) return null;

  const formattedNominal = formatRupiahAmount(form.priceDigits);
  const pricePreview = composePackagePrice(form.priceDigits, form.priceUnit, form.customPriceUnit);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-bold text-gray-900">{editing ? "Edit Paket" : "Tambah Paket Baru"}</h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-5 overflow-y-auto p-6">
          <BranchLocationField
            value={form.location}
            ownLocation={ownLocation}
            onChange={(value) => setForm({ ...form, location: value })}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Nama Paket</label>
              <input
                required
                maxLength={200}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Paket Arisan"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Kategori Paket</label>
              <HannahSelect
                ariaLabel="Kategori Paket"
                value={form.categoryChoice}
                onChange={(nextVal) => setForm({ ...form, categoryChoice: nextVal })}
                options={[
                  ...availableCategories.map((cat) => ({ value: cat, label: cat })),
                  { value: "__custom__", label: "+ Kategori Baru (Kustom)...", accent: true },
                ]}
              />
              {form.categoryChoice === "__custom__" && (
                <input
                  required
                  maxLength={80}
                  value={form.customCategory}
                  onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                  placeholder="Tulis nama kategori baru..."
                  className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              )}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50/70 p-4">
            <label className="mb-2 block text-sm font-medium text-gray-700">Harga Paket &amp; Satuan</label>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formattedNominal}
                  onChange={(e) => setForm({ ...form, priceDigits: sanitizeDigits(e.target.value) })}
                  placeholder="Ketik angka, mis. 80000"
                  aria-label="Nominal Harga Paket"
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <p className="mt-1 text-[11px] text-gray-500">
                  Ketik angka saja, otomatis terformat menjadi <span className="font-semibold">Rpxxx.xxx</span>.
                </p>
              </div>
              <div>
                <HannahSelect
                  ariaLabel="Satuan Harga Paket"
                  value={form.priceUnit}
                  onChange={(nextVal) => setForm({ ...form, priceUnit: nextVal })}
                  options={PRICE_UNIT_OPTIONS.map((opt) => ({
                    value: opt.value,
                    label: opt.label,
                    accent: opt.value === "__custom__",
                  }))}
                />
                {form.priceUnit === "__custom__" && (
                  <input
                    type="text"
                    maxLength={40}
                    value={form.customPriceUnit}
                    onChange={(e) => setForm({ ...form, customPriceUnit: e.target.value })}
                    placeholder="Contoh: / 30 orang, / sesi"
                    className="mt-2 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                )}
              </div>
            </div>
            {pricePreview && (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-primary/20 bg-white px-3 py-2 text-xs text-gray-600">
                <span>Pratinjau tarif:</span>
                <span className="font-bold text-primary" data-testid="price-preview">
                  {pricePreview}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Deskripsi Paket</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Paket Included (Benefit Paket)</label>
            <div className="flex gap-2">
              <input
                value={newIncluded}
                onChange={(e) => setNewIncluded(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addIncluded();
                  }
                }}
                className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder="Contoh: Buffet Lunch untuk 30 orang"
              />
              <button
                type="button"
                onClick={addIncluded}
                className="rounded-md border border-primary px-3 text-sm font-medium text-primary hover:bg-primary hover:text-white"
              >
                Tambah
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {form.included.map((entry, index) => (
                <li key={`${entry}-${index}`} className="flex items-center justify-between rounded bg-gray-50 px-3 py-2 text-sm">
                  <span>{entry}</span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, included: form.included.filter((_, i) => i !== index) })}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Foto Paket</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-gray-300 px-3 py-3 text-sm text-gray-600 hover:bg-gray-50">
              <Upload size={18} />
              {file ? file.name : "Unggah gambar"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const selected = e.target.files?.[0] || null;
                  setFile(selected);
                  if (preview) URL.revokeObjectURL(preview);
                  setPreview(selected ? URL.createObjectURL(selected) : null);
                }}
              />
            </label>
            {(preview || editing?.imageUrl) && (
              <div className="relative mt-3 h-40 w-64 overflow-hidden rounded-md border">
                <Image
                  src={preview || imageSrc(editing?.imageUrl || "")}
                  alt="Preview paket"
                  fill
                  sizes="256px"
                  className="object-cover"
                />
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 border-t pt-5">
            <button type="button" disabled={isSubmitting} onClick={onClose} className="rounded-md px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50">
              Batal
            </button>
            <button type="submit" disabled={isSubmitting} className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50">
              {isSubmitting ? "Menyimpan..." : "Simpan Data"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
