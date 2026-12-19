import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LenisProvider from "@/components/LenisProvider";
import BranchTransitionProvider from "@/components/BranchTransitionLoader";
import { SERVER_API_URL } from "@/lib/api";
import type { BranchLogos } from "@/lib/branches";

const PUBLIC_LAYOUT_KEYS =
  "footer_about,footer_address,footer_phone,footer_email,footer_links,footer_about_padang,footer_address_padang,footer_phone_padang,footer_email_padang,footer_links_padang,brand_logo_padang,brand_logo_painan";

async function getPublicLayoutSettings() {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings?keys=${PUBLIC_LAYOUT_KEYS}`, {
      next: { revalidate: 300, tags: ['settings'] }
    });
    if (!res.ok) return {};
    return res.json();
  } catch {
    return {};
  }
}

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getPublicLayoutSettings();
  const branchLogos: BranchLogos = {
    padang: settings.brand_logo_padang || '',
    painan: settings.brand_logo_painan || '',
  };

  return (
    <LenisProvider>
      <BranchTransitionProvider branchLogos={branchLogos}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm font-bold focus:text-white focus:shadow-lg"
        >
          Lewati ke konten utama
        </a>
        <Header branchLogos={branchLogos} />
        <main id="main-content">
          {children}
        </main>
        <Footer initialSettings={settings} branchLogos={branchLogos} />
      </BranchTransitionProvider>
    </LenisProvider>
  );
}
