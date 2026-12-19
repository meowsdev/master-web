import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";
import Script from "next/script";
import AppProviders from "@/providers/AppProviders";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { SITE_URL, getSiteMeta } from "@/lib/site-meta";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// supeer.app typography (`--font-brand` in globals.css): one font for everything, Noto Sans Bengali. It holds both
// Bangla and English, drawn to sit together (same height and weight in mixed text), stays clear at small sizes, and is
// Android's own Bangla font, so the mobile app can use the very same one. Variable: every weight from one file.
const notoSansBengali = Noto_Sans_Bengali({
  variable: "--font-noto-bengali",
  subsets: ["bengali", "latin"],
});

/*
 * The tab icon and the share card are the ones an admin uploaded in Settings -> "Link share card"; each one they
 * have not uploaded falls back to the brand's own static file (owner, 2026-12-19). The uploaded pictures are
 * served through this site's own /site-icon and /share-image, because a browser will not take a favicon, and
 * Facebook will not take a share picture, from the backend's separate (sometimes http) address.
 *
 * The company logo an admin sets on the Company Profile still shows only in Support: it stands in for a share
 * picture that was never uploaded, nothing more.
 *
 * icon.svg (any size, sharp) stays first for browsers that take SVG, since an uploaded PNG cannot beat it for
 * sharpness; apple-icon.png (180x180, white) is the home-screen icon.
 */
function brandIcons(version: string): Metadata["icons"] {
  return {
    icon: [
      { url: "/brand/icon.svg", type: "image/svg+xml" },
      { url: `/site-icon?v=${version}`, sizes: "48x48" },
    ],
    apple: { url: "/brand/apple-icon.png", sizes: "180x180" },
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const meta = await getSiteMeta();
  const title = meta.shareTitle || `${BRAND_NAME} | ${BRAND_TAGLINE}.`;
  const description = meta.shareDescription || "Super app - On-demand services and instant consultation";
  // A new picture gets a new address, so a browser that kept the old icon fetches this one at once.
  const version = meta.updatedAt ? String(Date.parse(meta.updatedAt)) : "0";
  const shareImage = `/share-image?v=${version}`;

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    icons: brandIcons(version),
    openGraph: {
      type: "website",
      url: SITE_URL,
      siteName: BRAND_NAME,
      title,
      description,
      images: [{ url: shareImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoSansBengali.variable} h-full antialiased`}
    >
      <head>
        <Script
          id="theme-initializer"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              // Light-only: ignore any stored or system dark preference.
              document.documentElement.classList.remove('dark');
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-surface dark:bg-[#0b141a] text-ink dark:text-[#F7F5F3]">
        {/* The brand gradient for icon strokes (`stroke: url(#supeer-gradient)`, e.g. the outlined + in globals.css). */}
        <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
          <defs>
            <linearGradient id="supeer-gradient" gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="20" y2="20">
              <stop offset="0.06" stopColor="#FFD60C" />
              <stop offset="0.52" stopColor="#38C792" />
              <stop offset="0.94" stopColor="#3388FE" />
            </linearGradient>
          </defs>
        </svg>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

