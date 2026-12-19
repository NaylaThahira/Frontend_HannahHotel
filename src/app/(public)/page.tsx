import HannahPortal from '@/components/HannahPortal'
import { SERVER_API_URL } from '@/lib/api'
import { getHotelBranches } from '@/lib/branch-server'

const PORTAL_SETTINGS_KEYS =
  'home_hero_title,home_hero_image,home_whatsapp_number,home_whatsapp_number_padang,contact_phone,contact_padang_phone,footer_phone,footer_phone_padang,footer_email,footer_email_padang,contact_email,contact_padang_email'

async function getSettings() {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings?keys=${PORTAL_SETTINGS_KEYS}`, {
      next: { revalidate: 300, tags: ['settings'] }
    })
    if (!res.ok) return {}
    return res.json()
  } catch (error) {
    console.error(error)
    return {}
  }
}

export default async function HomePage() {
  const [settings, branches] = await Promise.all([
    getSettings(),
    getHotelBranches(),
  ])

  const padangWhatsapp =
    settings.home_whatsapp_number_padang ||
    settings.contact_padang_phone ||
    settings.footer_phone_padang ||
    ''
  const painanWhatsapp =
    settings.home_whatsapp_number ||
    settings.contact_phone ||
    settings.footer_phone ||
    ''
  const email =
    settings.footer_email ||
    settings.contact_email ||
    settings.footer_email_padang ||
    settings.contact_padang_email ||
    ''

  return (
    <HannahPortal
      title={settings.home_hero_title}
      heroImage={settings.home_hero_image}
      branches={branches}
      footerContact={{ padangWhatsapp, painanWhatsapp, email }}
    />
  )
}
