import { Html, Head, Main, NextScript } from "next/document";
import { SITE } from "@/lib/seo/config";

export default function Document() {
  return (
    <Html lang="en-NG">
      <Head>
        <meta charSet="utf-8" />
        <meta name="theme-color" content={SITE.themeColor} />
        <meta name="format-detection" content="telephone=yes, email=no, address=no" />
        <meta name="author" content={SITE.legalName} />
        <link rel="icon" href="/nssec.jpeg" />
        <link rel="apple-touch-icon" href="/nssec.jpeg" />
        <link rel="manifest" href="/site.webmanifest" />
        <link rel="alternate" type="application/rss+xml" title="NSSEC News & Press Releases" href="/rss.xml" />
        {/* Warm up connections to the image/CMS hosts used on most pages. */}
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </Head>
      <body className="font-sans scroll-smooth bg-white antialiased">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
