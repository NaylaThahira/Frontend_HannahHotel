export const DEFAULT_PACKAGE_CATEGORY = 'Paket Lainnya'

export type CategorySalesCopy = {
  experienceTitle: string
  experienceNarrative: string
  experienceHighlights: string[]
  serviceEyebrow: string
  serviceTitle: string
  serviceBody: string
}

export type CategorySalesCopyOverrides = Partial<Record<string, Partial<CategorySalesCopy>>>

function normalizeCategoryKey(name: string): string {
  return name.trim().toLowerCase()
}

/**
 * Formats any raw or partially formatted package price into standard Indonesian financial format:
 * e.g. "80000" -> "Rp80.000", "Rp.2.700.000" -> "Rp2.700.000", "80000 nett / orang" -> "Rp80.000 nett / orang"
 */
export function formatIndonesianCurrencyDisplay(rawPrice?: string): string {
  const trimmed = (rawPrice || '').trim()
  if (!trimmed) return ''
  const match = trimmed.match(/^(?:(?:rp\.?|idr)\s*)?([\d.,]+)(?:\s*(.*))?$/i)
  if (!match) return trimmed
  const digits = (match[1] || '').replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  if (!digits) return trimmed
  const formattedDigits = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const unit = (match[2] || '').trim()
  return unit ? `Rp${formattedDigits} ${unit}` : `Rp${formattedDigits}`
}

export function parseCategoryCopyOverrides(rawJson?: string): CategorySalesCopyOverrides {
  if (!rawJson || typeof rawJson !== 'string' || !rawJson.trim()) return {}
  try {
    const parsed = JSON.parse(rawJson)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed as CategorySalesCopyOverrides
  } catch {
    return {}
  }
}

export function getCategorySalesCopy(
  categoryName: string,
  branchLabel: string,
  overrides?: CategorySalesCopyOverrides
): CategorySalesCopy {
  const key = normalizeCategoryKey(categoryName)

  let base: CategorySalesCopy

  if (key.includes('meeting') || key.includes('mice') || key.includes('rapat')) {
    base = {
      experienceTitle: 'Standar Pertemuan Profesional',
      experienceNarrative:
        'Kami memahami bahwa keberhasilan rapat, pelatihan, maupun konferensi ditentukan oleh fokus peserta dan kelancaran teknis. Setiap ruang pertemuan disiapkan dengan tata cahaya optimal, sirkulasi udara sejuk, dan layanan konsumsi tepat waktu.',
      experienceHighlights: [
        'Tata letak meja fleksibel (Classroom, U-Shape, Theater, atau Boardroom)',
        'Dukungan perangkat presentasi, tata suara jernih, dan koneksi Wi-Fi stabil',
        'Sajian Coffee Break & Business Lunch halal yang disiapkan segar tepat jadwal',
      ],
      serviceEyebrow: 'Pendampingan Acara Korporasi',
      serviceTitle: 'Koordinasi Teknis & Jamuan Tanpa Celah dari Awal hingga Selesai',
      serviceBody: `Tim Event & Banquet Hannah Hotel Syari'ah ${branchLabel} siap mendampingi pengaturan kapasitas peserta, konfigurasi kursi, hingga penyesuaian menu konsumsi sesuai anggaran instansi atau perusahaan Anda.`,
    }
  } else if (key.includes('arisan') || key.includes('gathering') || key.includes('reuni')) {
    base = {
      experienceTitle: 'Kehangatan Silaturahmi Tanpa Repot',
      experienceNarrative:
        'Tidak perlu lagi pusing memikirkan katering dan tempat berkumpul. Area jamuan kami dirancang agar setiap anggota arisan maupun keluarga besar dapat berbincang santai, menikmati hidangan prasmanan hangat, dan bersuka cita bersama.',
      experienceHighlights: [
        'Area berkumpul yang nyaman dengan privasi terjaga untuk grup & komunitas',
        'Ragam menu Buffet halal bercita rasa otentik yang disukai semua kalangan',
        'Suasana santai dengan dukungan fasilitas hiburan untuk mencairkan suasana',
      ],
      serviceEyebrow: 'Rekomendasi Jamuan Komunitas',
      serviceTitle: 'Kapasitas Meja & Pilihan Menu Prasmanan yang Fleksibel',
      serviceBody: `Berapa pun jumlah anggota arisan atau rombongan gathering Anda, tim reservasi Hannah Hotel Syari'ah ${branchLabel} siap mengatur tata meja terbaik dan rekomendasi menu favorit tamu kami.`,
    }
  } else if (key.includes('wedding') || key.includes('event') || key.includes('nikah') || key.includes('lamaran')) {
    base = {
      experienceTitle: 'Kemuliaan Momen Sakral & Perayaan Keluarga',
      experienceNarrative:
        'Setiap perayaan istimewa layak mendapatkan perhatian pada detail terkecil. Dari penyambutan keluarga hingga kelancaran jamuan tamu undangan, kami memastikan suasana berlangsung khidmat, hangat, dan berkesan.',
      experienceHighlights: [
        'Ruang acara representatif yang mudah dipadukan dengan konsep dekorasi pilihan',
        'Sajian jamuan prasmanan berkualitas tinggi dengan penyajian higienis & rapi',
        'Kenyamanan akses parkir serta fasilitas musholla yang bersih bagi tamu undangan',
      ],
      serviceEyebrow: 'Konsultasi Perayaan Spesial',
      serviceTitle: 'Pendampingan Personal untuk Hari Bahagia Tanpa Khawatir',
      serviceBody: `Diskusikan konsep acara, alur kedatangan tamu, hingga kombinasi menu jamuan bersama spesialis acara Hannah Hotel Syari'ah ${branchLabel} agar keluarga dapat fokus menikmati momen bahagia.`,
    }
  } else if (key.includes('menginap') || key.includes('honeymoon') || key.includes('stay') || key.includes('kamar')) {
    base = {
      experienceTitle: 'Kualitas Istirahat & Keramahtamahan Syari’ah',
      experienceNarrative:
        'Dirancang bagi tamu yang menginginkan lebih dari sekadar tempat bermalam. Paket akomodasi kami menggabungkan kebersihan kamar berstandar tinggi, suasana tenang, serta layanan bersantap yang memudahkan perjalanan Anda.',
      experienceHighlights: [
        'Kamar bersih dan terawat dengan suasana tenang untuk istirahat berkualitas',
        'Kemudahan akses menuju destinasi utama dan pusat kuliner sekitar hotel',
        'Pelayanan resepsionis dan staf yang sigap membantu kebutuhan perjalanan Anda',
      ],
      serviceEyebrow: 'Penyesuaian Masa Menginap',
      serviceTitle: 'Rencana Perjalanan Keluarga & Kunjungan Dinas Lebih Praktis',
      serviceBody: `Hubungi tim resepsionis Hannah Hotel Syari'ah ${branchLabel} untuk mengatur jadwal check-in, kebutuhan kamar berdekatan bagi rombongan keluarga, maupun paket menginap jangka panjang.`,
    }
  } else if (key.includes('kafe') || key.includes('resto') || key.includes('kuliner') || key.includes('dining')) {
    base = {
      experienceTitle: 'Cita Rasa Terkurasi dalam Suasana Hangat',
      experienceNarrative:
        'Mulai dari hidangan khas Nusantara hingga sajian favorit keluarga, setiap paket bersantap di Kafe & Resto kami diracik dari bahan segar pilihan dengan porsi memuaskan dan penyajian berkelas.',
      experienceHighlights: [
        'Bahan baku halal berkualitas yang diolah langsung oleh tim dapur berpengalaman',
        'Suasana ruang makan yang nyaman untuk bersantap santai maupun diskusi ringan',
        'Pilihan paket grup yang ekonomis dengan variasi menu lengkap',
      ],
      serviceEyebrow: 'Reservasi Meja & Menu Grup',
      serviceTitle: 'Siap Menjamu Rombongan Keluarga, Komunitas, dan Tamu Instansi',
      serviceBody: `Pesan lebih awal melalui tim Kafe & Resto Hannah Hotel Syari'ah ${branchLabel} agar meja dan hidangan hangat langsung siap tersaji tepat saat rombongan Anda tiba.`,
    }
  } else if (key.includes('sport') || key.includes('wellness') || key.includes('gym') || key.includes('fitness')) {
    base = {
      experienceTitle: 'Kebugaran Optimal dalam Suasana Nyaman & Aman',
      experienceNarrative:
        'Jaga kebugaran tubuh dan energi harian Anda di Hannah Sport Centre. Area fitness kami dirancang nyaman, bersih, dan aman dengan pilihan alat latihan lengkap untuk menunjang rutinitas olahraga harian maupun kunjungan santai.',
      experienceHighlights: [
        'Akses latihan Full Time per kunjungan tanpa kewajiban keanggotaan tahunan',
        'Jadwal operasional fleksibel dari pagi hingga malam hari (Senin–Minggu)',
        'Lingkungan olahraga yang bersih, tertib, nyaman, dan ramah bagi seluruh kalangan',
      ],
      serviceEyebrow: 'Hannah Sport Centre',
      serviceTitle: 'Fasilitas Latihan Lengkap untuk Kebugaran Harian Anda',
      serviceBody: `Datang langsung ke Hannah Sport Centre di Hannah Hotel Syari'ah ${branchLabel} atau hubungi resepsionis kami untuk informasi jam operasional, kunjungan grup, maupun jadwal latihan terbaik.`,
    }
  } else {
    base = {
      experienceTitle: 'Nilai Lebih untuk Setiap Agenda Anda',
      experienceNarrative:
        'Kami merangkum kebutuhan ruang, sajian bersantap, dan fasilitas pendukung ke dalam paket yang praktis dan transparan. Anda cukup memilih paket yang paling sesuai, dan tim kami yang akan memastikan seluruh detailnya berjalan sempurna.',
      experienceHighlights: [
        'Kombinasi fasilitas ruang, konsumsi, dan layanan yang praktis dalam satu paket',
        'Standar pelayanan syari’ah yang ramah, bersih, dan mengutamakan kenyamanan tamu',
        'Fleksibilitas penyesuaian kuota peserta maupun fasilitas tambahan sesuai kebutuhan',
      ],
      serviceEyebrow: 'Konsultasi & Penyesuaian Paket',
      serviceTitle: 'Rekomendasi Terbaik Sesuai Jumlah Tamu dan Kebutuhan Acara',
      serviceBody: `Masih menimbang paket yang paling pas? Konsultasikan rencana acara atau kunjungan Anda bersama tim reservasi Hannah Hotel Syari'ah ${branchLabel} untuk mendapatkan rekomendasi paling efisien.`,
    }
  }

  const customOverride = overrides?.[categoryName] || overrides?.[key]
  if (!customOverride) return base

  return {
    experienceTitle: customOverride.experienceTitle?.trim() || base.experienceTitle,
    experienceNarrative: customOverride.experienceNarrative?.trim() || base.experienceNarrative,
    experienceHighlights:
      Array.isArray(customOverride.experienceHighlights) &&
      customOverride.experienceHighlights.some((h) => typeof h === 'string' && h.trim())
        ? customOverride.experienceHighlights.map((h) => h.trim()).filter(Boolean)
        : base.experienceHighlights,
    serviceEyebrow: customOverride.serviceEyebrow?.trim() || base.serviceEyebrow,
    serviceTitle: customOverride.serviceTitle?.trim() || base.serviceTitle,
    serviceBody: customOverride.serviceBody?.trim() || base.serviceBody,
  }
}
