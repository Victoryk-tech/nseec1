import "@/styles/globals.css";
import Head from "next/head";
import { Playfair_Display } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { getSiteLayout } from "@/components/landingpages/layout/SiteLayout";

// Variable font: one self-hosted file covers every weight, no layout shift,
// no render-blocking request to Google.
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const toastOptions = {
  duration: 4000,
  style: { borderRadius: "10px", fontSize: "14px" },
  success: { style: { background: "#f0fdfc", border: "1px solid #24c2c2", color: "#082c2c" } },
  error: { style: { background: "#fff1f2", border: "1px solid #fca5a5", color: "#7f1d1d" } },
};

/**
 * Layouts are chosen per page via `Page.getLayout`:
 *   - public pages → SiteLayout (Navbar + Footer)  [default]
 *   - /dashboard/* → getDashboardLayout (auth-guarded shell)
 *   - /staff-portal/* → getAuthLayout (bare)
 */
export default function App({ Component, pageProps }) {
  const getLayout = Component.getLayout ?? getSiteLayout;

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </Head>
      {/* Expose the font on :root so portals (modals, toasts) inherit it too. */}
      <style jsx global>{`
        :root {
          --font-playfair: ${playfair.style.fontFamily};
        }
      `}</style>
      {getLayout(<Component {...pageProps} />)}
      <Toaster position="top-right" toastOptions={toastOptions} />
    </>
  );
}
