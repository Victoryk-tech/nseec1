/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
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
