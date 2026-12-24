import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const isLocal = supabase ? ["127.0.0.1", "localhost"].includes(supabase.hostname) : false;
const dev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  // Next inserta scripts en línea para hidratar; un nonce obligaría a renderizar todo de forma dinámica.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase?.origin ?? ""}`,
  "font-src 'self'",
  `connect-src 'self' ${dev ? "ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Netlify solo expone estas variables al compilar: se fijan acá para usarlas en tiempo de ejecución.
  env: { HOSTING: process.env.NETLIFY ? "netlify" : process.env.VERCEL ? "vercel" : "other", HOSTING_URL: process.env.NETLIFY ? (process.env.URL ?? "") : "" },
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabase
      ? [{ protocol: supabase.protocol.slice(0, -1) as "http" | "https", hostname: supabase.hostname, port: supabase.port, pathname: "/storage/v1/object/public/media/**" }]
      : [],
    dangerouslyAllowLocalIP: isLocal,
    minimumCacheTTL: 2678400,
  },
  experimental: { serverActions: { bodySizeLimit: "4mb" }, optimizePackageImports: ["lucide-react"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(isLocal ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
        ],
      },
      // Next envía «stale-while-revalidate» también al navegador, y Firefox mostraría precios viejos. Netlify y Vercel ya lo resuelven en su CDN.
      ...(dev || process.env.NETLIFY || process.env.VERCEL
        ? []
        : [{ source: "/((?!_next/|demo/|admin|pedido).*)", headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] }]),
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
};
export default nextConfig;
