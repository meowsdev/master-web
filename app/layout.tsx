import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";
import Script from "next/script";
import AppProviders from "@/providers/AppProviders";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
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
 * The favicon is always the brand's own static files in public/brand, never the company logo from the backend
 * (owner's choice, 2026-12-06): the logo an admin uploads on the Company Profile shows only in Support.
 * icon.svg (any size, sharp), icon.png (48×48, for browsers without SVG icons), apple-icon.png (180×180, white).
 */
const BRAND_ICONS: Metadata["icons"] = {
  icon: [
    { url: "/brand/icon.svg", type: "image/svg+xml" },
    { url: "/brand/icon.png", type: "image/png", sizes: "48x48" },
  ],
  apple: { url: "/brand/apple-icon.png", sizes: "180x180" },
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `${BRAND_NAME} | ${BRAND_TAGLINE}.`,
    description: "Super app - On-demand services and instant consultation",
    icons: BRAND_ICONS,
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

