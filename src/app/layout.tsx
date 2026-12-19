import type { Metadata } from "next";
import "./globals.css";
import { Inter, Playfair_Display } from "next/font/google";
import { cn } from "@/lib/utils";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.hannahhotelsyariah.com";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Hannah Group | Hannah Guest House & Hannah Hotel Syari'ah",
    template: "%s",
  },
  description:
    "Kenyamanan Islami di Sumatera Barat di Hannah Guest House Syari'ah Padang & Hannah Hotel Syari'ah Painan. Informasi kamar, fasilitas, paket acara, dan reservasi resmi.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Hannah Group",
    title: "Hannah Group | Hannah Guest House & Hannah Hotel Syari'ah",
    description:
      "Kenyamanan Islami di Sumatera Barat di Hannah Guest House Syari'ah Padang & Hannah Hotel Syari'ah Painan.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hannah Group | Hannah Guest House & Hannah Hotel Syari'ah",
    description:
      "Kenyamanan Islami di Sumatera Barat di Hannah Guest House Syari'ah Padang & Hannah Hotel Syari'ah Painan.",
  },
};

const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "Hannah Group",
  url: SITE_URL,
  subOrganization: [
    {
      "@type": "Hotel",
      "@id": `${SITE_URL}/padang#hotel`,
      name: "Hannah Guest House Syari'ah Padang",
      url: `${SITE_URL}/padang`,
      address: {
        "@type": "PostalAddress",
        streetAddress: "Jl. Andalas No. 94, Andalas, Kec. Padang Timur",
        addressLocality: "Padang",
        addressRegion: "Sumatera Barat",
        postalCode: "25171",
        addressCountry: "ID",
      },
    },
    {
      "@type": "Hotel",
      "@id": `${SITE_URL}/painan#hotel`,
      name: "Hannah Hotel Syari'ah Painan",
      url: `${SITE_URL}/painan`,
      address: {
        "@type": "PostalAddress",
        streetAddress: "Jl. Ilyas Yakub No. 24",
        addressLocality: "Painan",
        addressRegion: "Sumatera Barat",
        addressCountry: "ID",
      },
    },
  ],
};

const BRANCH_INTRO_GUARD_SCRIPT = `(function(){try{var p=window.location.pathname;if(p!=='/padang'&&p!=='/painan')return;var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];if(nav&&nav.type==='reload')return;var branch=p.slice(1);var ref=document.referrer?new URL(document.referrer):null;var fromPortal=Boolean(ref&&ref.origin===window.location.origin&&ref.pathname==='/');var pending=sessionStorage.getItem('hannah_branch_intro');if(fromPortal||pending===branch){document.documentElement.setAttribute('data-branch-entering',branch);setTimeout(function(){document.documentElement.removeAttribute('data-branch-entering');},4000);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning className={cn("font-sans", inter.variable, playfair.variable)}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BRANCH_INTRO_GUARD_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
      </head>
      <body className="min-h-screen overflow-x-clip bg-cream text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
