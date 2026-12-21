/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Optional: build into another folder (e.g. while `next dev` holds .next).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: {
    // Custom loader: Cloudinary images are resized + converted to AVIF/WebP on
    // Cloudinary's CDN; everything else (local files, external og:images from
    // news sites) is served as-is, so no host allow-list is needed.
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.js",
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [32, 64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  experimental: {
    // Tree-shake these barrel-heavy packages so pages only ship the icons/parts they use.
    optimizePackageImports: ["lucide-react", "react-icons", "framer-motion", "recharts"],
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "X-DNS-Prefetch-Control", value: "on" },
      {
        // Structural CSP: blocks plugins, <base> hijacking, clickjacking by other
        // sites and forms posting off-site — without breaking analytics/embeds.
        key: "Content-Security-Policy",
        value: "object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'; upgrade-insecure-requests",
      },
    ];
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: security },
      { source: "/dashboard/:path*", headers: noindex },
      { source: "/dashboard", headers: noindex },
      { source: "/staff-portal/:path*", headers: noindex },
      {
        // Long-lived caching for static images in /public.
        source: "/:all*(jpg|jpeg|png|webp|svg|ico)",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
  async redirects() {
    // The Education Data section was consolidated under /education-data/*.
    // These preserve any bookmarked/indexed links to the old flat routes.
    return [
      // /media has no page of its own; the article breadcrumb links to it.
      { source: "/media", destination: "/media/nssec-news", permanent: false },
      { source: "/statistics", destination: "/education-data/statistics", permanent: true },
      { source: "/statistics/:path*", destination: "/education-data/statistics/:path*", permanent: true },
      { source: "/demographics", destination: "/education-data/demographics", permanent: true },
      { source: "/demographics/:path*", destination: "/education-data/demographics/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
