export const contactDefaults = {
  contact_title: 'Hubungi Kami',
  contact_description: 'Kami siap membantu merencanakan masa inap Anda. Hubungi cabang Padang atau Painan untuk pertanyaan, kebutuhan khusus, atau reservasi.',
  contact_form_title: 'Kirim Pesan',
  contact_fields_json: '',
  contact_name_label: 'Nama Lengkap',
  contact_name_placeholder: 'Masukkan nama Anda',
  contact_email_label: 'Email',
  contact_email_placeholder: 'contoh@email.com',
  contact_phone_label: 'Nomor HP / WhatsApp',
  contact_phone_placeholder: '0812 3456 7890',
  contact_message_label: 'Pesan Anda',
  contact_message_placeholder: 'Tuliskan pertanyaan atau kebutuhan Anda di sini...',
  contact_submit_label: 'Kirim Pesan',
  contact_address_label: 'Alamat',
  contact_hotel_name: "Hannah Hotel Syari'ah Painan",
  contact_address: 'Jl. Ilyas Yakub No.24, Painan, Pesisir Selatan',
  contact_info_label: 'Kontak',
  contact_info_title: 'Hubungi Langsung',
  contact_phone: '0811 6617 717',
  contact_email: 'info@hannahhotel.id',
  contact_map_latitude: '-1.3447921',
  contact_map_longitude: '100.5782687',
  contact_map_url: 'https://maps.app.goo.gl/GvfpnC9SNYi6ZkiH9',
  contact_map_label: 'Buka di Google Maps',
}

export type ContactSettings = typeof contactDefaults

export function getContactSettings(data: Record<string, unknown>, defaults: ContactSettings = contactDefaults): ContactSettings {
  const settings = { ...defaults }
  for (const key of Object.keys(settings) as (keyof ContactSettings)[]) {
    if (typeof data[key] === 'string' && data[key].trim()) settings[key] = data[key]
  }
  for (const [key, limit] of [['contact_map_latitude', 90], ['contact_map_longitude', 180]] as const) {
    const value = Number(settings[key])
    if (!Number.isFinite(value) || Math.abs(value) > limit) settings[key] = defaults[key]
  }
  try {
    if (!['http:', 'https:'].includes(new URL(settings.contact_map_url).protocol)) settings.contact_map_url = defaults.contact_map_url
  } catch {
    settings.contact_map_url = defaults.contact_map_url
  }
  return settings
}

export const padangContactDefaults: ContactSettings = {
  ...contactDefaults,
  contact_hotel_name: "Hannah Guest House Syari'ah",
  contact_address: '', contact_phone: '', contact_email: '',
  contact_map_latitude: '-0.9381099', contact_map_longitude: '100.3867207',
  contact_map_url: 'https://www.google.com/maps/place/Hannah+Guest+House+Syariah/@-0.9381099,100.3867207,793m/data=!3m2!1e3!4b1!4m9!3m8!1s0x2fd4b9c5113c0d27:0x6092b8a1f60a81ad!5m2!4m1!1i2!8m2!3d-0.9381099!4d100.3867207!16s%2Fg%2F11wjbcb_h_?entry=ttu',
};

export function contactSettingKey(key: keyof ContactSettings, location: string) {
  return location === 'padang' ? key.replace(/^contact_/, 'contact_padang_') : key;
}

function parseBranchInfoField(raw: unknown, field: 'title' | 'location'): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return typeof parsed[field] === 'string' ? parsed[field].trim() : '';
  } catch {
    return '';
  }
}

export function getBranchContactSettings(data: Record<string, unknown>, location: string): ContactSettings {
  if (location === 'painan') {
    const enriched: Record<string, unknown> = {
      ...data,
      contact_hotel_name:
        (typeof data.contact_hotel_name === 'string' && data.contact_hotel_name.trim()) ||
        parseBranchInfoField(data.branch_info_painan, 'title'),
      contact_address:
        (typeof data.contact_address === 'string' && data.contact_address.trim()) ||
        parseBranchInfoField(data.branch_info_painan, 'location') ||
        (typeof data.footer_address === 'string' ? data.footer_address.trim() : ''),
      contact_phone:
        (typeof data.contact_phone === 'string' && data.contact_phone.trim()) ||
        (typeof data.footer_phone === 'string' ? data.footer_phone.trim() : ''),
      contact_email:
        (typeof data.contact_email === 'string' && data.contact_email.trim()) ||
        (typeof data.footer_email === 'string' ? data.footer_email.trim() : ''),
    };
    return getContactSettings(enriched);
  }
  const mapped: Record<string, unknown> = Object.fromEntries(
    Object.keys(padangContactDefaults).map((key) => [
      key,
      data[contactSettingKey(key as keyof ContactSettings, location)],
    ])
  );
  if (typeof mapped.contact_hotel_name !== 'string' || !mapped.contact_hotel_name.trim()) {
    mapped.contact_hotel_name = parseBranchInfoField(data.branch_info_padang, 'title');
  }
  if (typeof mapped.contact_address !== 'string' || !mapped.contact_address.trim()) {
    mapped.contact_address =
      parseBranchInfoField(data.branch_info_padang, 'location') ||
      (typeof data.footer_address_padang === 'string' ? data.footer_address_padang.trim() : '');
  }
  if (typeof mapped.contact_phone !== 'string' || !mapped.contact_phone.trim()) {
    mapped.contact_phone =
      typeof data.footer_phone_padang === 'string' ? data.footer_phone_padang.trim() : '';
  }
  if (typeof mapped.contact_email !== 'string' || !mapped.contact_email.trim()) {
    mapped.contact_email =
      typeof data.footer_email_padang === 'string' ? data.footer_email_padang.trim() : '';
  }
  return getContactSettings(mapped, padangContactDefaults);
}
