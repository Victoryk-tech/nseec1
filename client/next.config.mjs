/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Kept unoptimized: press releases render og:images from arbitrary external
    // news sites, which the optimizer would reject unless every host is listed.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io" },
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
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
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
      { source: "/statistics", destination: "/education-data/statistics", permanent: true },
      { source: "/statistics/:path*", destination: "/education-data/statistics/:path*", permanent: true },
      { source: "/demographics", destination: "/education-data/demographics", permanent: true },
      { source: "/demographics/:path*", destination: "/education-data/demographics/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
