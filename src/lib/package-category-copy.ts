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
  const brandName =
    branchLabel.toLowerCase() === 'padang'
      ? "Hannah Guest House Syari'ah"
      : `Hannah Hotel Syari'ah ${branchLabel}`

  let base: CategorySalesCopy

  if (key.includes('rapat') || key.includes('seminar') || key.includes('meeting') || key.includes('mice')) {
    base = {
      experienceTitle: 'Ruang Rapat Nyaman dan Siap Pakai',
      experienceNarrative:
        'Rapat, pelatihan, maupun seminar berjalan lebih fokus saat ruangan sejuk, terang, dan perlengkapannya siap digunakan. Semua kebutuhan tempat duduk hingga konsumsi kami atur agar acara Anda berjalan lancar.',
      experienceHighlights: [
        'Susunan meja dan kursi bisa disesuaikan dengan jumlah peserta acara',
        'Tersedia perangkat presentasi, pengeras suara jernih, dan Wi-Fi cepat',
        'Sajian camilan rehat dan makan siang halal disiapkan hangat tepat waktu',
      ],
      serviceEyebrow: 'Bantuan Persiapan Rapat',
      serviceTitle: 'Pengaturan Ruangan dan Konsumsi Praktis dari Awal hingga Selesai',
      serviceBody: `Tim ${brandName} siap membantu mengatur kapasitas peserta, tata letak kursi, serta pilihan menu makan sesuai kebutuhan dan anggaran kegiatan Anda.`,
    }
  } else if (key.includes('arisan') || key.includes('kumpul') || key.includes('keluarga') || key.includes('gathering') || key.includes('reuni')) {
    base = {
      experienceTitle: 'Kumpul Hangat Tanpa Repot',
      experienceNarrative:
        'Tidak perlu lagi repot memikirkan tempat dan makanan untuk acara kumpul bersama. Area jamuan kami nyaman untuk arisan, reuni, maupun makan bersama keluarga besar dengan hidangan prasmanan hangat.',
      experienceHighlights: [
        'Tempat berkumpul nyaman dan terjaga untuk rombongan keluarga atau komunitas',
        'Pilihan menu prasmanan halal yang cocok dinikmati semua usia',
        'Suasana akrab dan santai agar acara silaturahmi terasa lebih berkesan',
      ],
      serviceEyebrow: 'Pilihan Acara Bersama',
      serviceTitle: 'Pengaturan Meja dan Menu Prasmanan yang Fleksibel',
      serviceBody: `Berapa pun jumlah peserta arisan atau rombongan Anda, tim reservasi ${brandName} siap membantu memilihkan tata meja dan menu favorit.`,
    }
  } else if (key.includes('pernikahan') || key.includes('acara') || key.includes('wedding') || key.includes('event') || key.includes('nikah') || key.includes('lamaran')) {
    base = {
      experienceTitle: 'Momen Bahagia Lebih Khidmat dan Berkesan',
      experienceNarrative:
        'Setiap acara keluarga seperti lamaran, akad, maupun resepsi layak disiapkan dengan tenang. Mulai dari ruang acara hingga sajian tamu, semua kami bantu atur dengan rapi dan ramah.',
      experienceHighlights: [
        'Ruang acara luas dan mudah ditata sesuai tema dekorasi pilihan keluarga',
        'Hidangan prasmanan halal disajikan rapi, higienis, dan hangat',
        'Area parkir memadai serta musholla bersih untuk kenyamanan tamu undangan',
      ],
      serviceEyebrow: 'Konsultasi Acara Keluarga',
      serviceTitle: 'Persiapan Hari Spesial Lebih Tenang Bersama Tim Kami',
      serviceBody: `Diskusikan jumlah tamu, susunan acara, dan pilihan menu jamuan bersama tim ${brandName} agar Anda dan keluarga bisa menikmati acara tanpa khawatir.`,
    }
  } else if (key.includes('menginap') || key.includes('honeymoon') || key.includes('stay') || key.includes('kamar')) {
    base = {
      experienceTitle: 'Istirahat Tenang dalam Suasana Syari’ah',
      experienceNarrative:
        'Nikmati waktu istirahat yang bersih, tenang, dan nyaman bersama keluarga atau saat perjalanan kerja. Lokasi strategis memudahkan Anda menjangkau tempat makan dan tujuan utama di kota.',
      experienceHighlights: [
        'Kamar bersih dan terawat untuk tidur yang lebih nyenyak',
        'Akses mudah ke tempat wisata dan pusat kuliner terdekat',
        'Resepsionis 24 jam yang ramah dan siap membantu selama Anda menginap',
      ],
      serviceEyebrow: 'Bantuan Pemesanan Kamar',
      serviceTitle: 'Rencana Menginap Keluarga dan Perjalanan Kerja Lebih Praktis',
      serviceBody: `Hubungi resepsionis ${brandName} untuk menanyakan jadwal check-in, permintaan kamar bersebelahan untuk keluarga, atau paket menginap beberapa malam.`,
    }
  } else if (key.includes('makan') || key.includes('kafe') || key.includes('resto') || key.includes('kuliner') || key.includes('dining')) {
    base = {
      experienceTitle: 'Sajian Hangat untuk Dinikmati Bersama',
      experienceNarrative:
        'Dari masakan Nusantara hingga menu favorit keluarga, setiap hidangan di Kafe & Resto kami dimasak dari bahan segar pilihan dengan porsi pas dan rasa yang akrab di lidah.',
      experienceHighlights: [
        'Bahan makanan halal dan segar yang dimasak langsung oleh tim dapur kami',
        'Ruang makan nyaman untuk bersantai bersama keluarga atau rekan',
        'Tersedia paket makan rombongan yang hemat dengan pilihan menu lengkap',
      ],
      serviceEyebrow: 'Pemesanan Meja dan Makan Rombongan',
      serviceTitle: 'Siap Menjamu Keluarga, Komunitas, dan Rombongan Tamu',
      serviceBody: `Pesan meja dan menu lebih awal di ${brandName} agar hidangan hangat siap disajikan tepat saat rombongan Anda tiba.`,
    }
  } else if (key.includes('olahraga') || key.includes('kebugaran') || key.includes('sport') || key.includes('wellness') || key.includes('gym') || key.includes('fitness')) {
    base = {
      experienceTitle: 'Tetap Bugar di Tempat yang Nyaman',
      experienceNarrative:
        'Jaga kebugaran tubuh Anda di Hannah Sport Centre. Ruang olahraga kami bersih, aman, dan dilengkapi peralatan latihan untuk rutinitas harian maupun kunjungan santai.',
      experienceHighlights: [
        'Bisa langsung latihan per kunjungan tanpa harus berlangganan tahunan',
        'Buka setiap hari dari pagi hingga malam (Senin sampai Minggu)',
        'Ruang latihan bersih, tertib, dan nyaman untuk semua pengunjung',
      ],
      serviceEyebrow: 'Hannah Sport Centre',
      serviceTitle: 'Alat Latihan Lengkap untuk Kebugaran Harian Anda',
      serviceBody: `Datang langsung ke Hannah Sport Centre di ${brandName} atau hubungi resepsionis kami untuk info jam buka dan kunjungan rombongan.`,
    }
  } else {
    base = {
      experienceTitle: 'Pilihan Paket Praktis untuk Berbagai Kebutuhan',
      experienceNarrative:
        'Kebutuhan ruangan, konsumsi, dan fasilitas pendukung sudah kami siapkan dalam satu paket yang jelas dan praktis. Anda cukup memilih paket yang cocok dengan rencana acara Anda.',
      experienceHighlights: [
        'Ruangan, makanan, dan fasilitas sudah tergabung dalam satu paket praktis',
        'Pelayanan syari’ah yang ramah, bersih, dan mengutamakan kenyamanan tamu',
        'Jumlah peserta dan kebutuhan tambahan bisa disesuaikan dengan acara Anda',
      ],
      serviceEyebrow: 'Konsultasi Pilihan Paket',
      serviceTitle: 'Rekomendasi Paket Sesuai Jumlah Tamu dan Anggaran Anda',
      serviceBody: `Masih bingung memilih paket yang paling pas? Hubungi tim reservasi ${brandName} untuk mendapatkan saran terbaik sesuai rencana kegiatan Anda.`,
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
