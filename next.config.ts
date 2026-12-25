import type { NextConfig } from "next";

const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").origin;
  } catch {
    return "http://localhost:5000";
  }
})();

const isProd = process.env.NODE_ENV === "production";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${apiOrigin} https://images.unsplash.com https://basemaps.cartocdn.com https://*.basemaps.cartocdn.com https://*.cartocdn.com https://upload.wikimedia.org https:`,
  "font-src 'self' data: https://basemaps.cartocdn.com https://*.cartocdn.com",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  `connect-src 'self' ${apiOrigin} https://basemaps.cartocdn.com https://*.basemaps.cartocdn.com https://*.cartocdn.com`,
].join("; ");

const GLOBAL_SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const ADMIN_NO_STORE_HEADERS = [
  { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, max-age=0" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    const backend = (process.env.BACKEND_URL || apiOrigin).replace(/\/$/, '');
    return [
      { source: '/hotel-admin/api/auth/login', destination: `${backend}/api/auth/login` },
      {
        source: '/hotel-admin/:branch(padang|painan)/api/:path*',
        destination: `${backend}/:branch/api/:path*`,
      },
    ];
  },
  reactCompiler: process.env.NODE_ENV === "production",
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: GLOBAL_SECURITY_HEADERS },
      { source: "/admin", headers: ADMIN_NO_STORE_HEADERS },
      { source: "/admin/:path*", headers: ADMIN_NO_STORE_HEADERS },
      { source: "/adminPadang", headers: ADMIN_NO_STORE_HEADERS },
      { source: "/adminPadang/:path*", headers: ADMIN_NO_STORE_HEADERS },
      { source: "/adminPainan", headers: ADMIN_NO_STORE_HEADERS },
      { source: "/adminPainan/:path*", headers: ADMIN_NO_STORE_HEADERS },
      { source: "/api/:path*", headers: ADMIN_NO_STORE_HEADERS },
    ];
  },
  images: {
    unoptimized: process.env.NEXT_IMAGE_UNOPTIMIZED === "true",
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: "/uploads/**",
      },
      ...(process.env.NEXT_PUBLIC_API_HOST
        ? [
            {
              protocol: "https" as const,
              hostname: process.env.NEXT_PUBLIC_API_HOST,
              port: "",
              pathname: "/uploads/**",
            },
          ]
        : []),
    ],
  },
};

export default nextConfig;
