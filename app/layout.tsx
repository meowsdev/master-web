import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";
import Script from "next/script";
import AppProviders from "@/providers/AppProviders";
import { API_BASE_URL } from "@/lib/api-config";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { companyFaviconHref } from "@/lib/company-favicon";
import type { CompanyProfile } from "@/services/company-profile.service";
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

// The built-in icons in public/brand, used when the company has no logo or the API cannot be reached.
const FALLBACK_ICONS: Metadata["icons"] = {
  icon: [
    { url: "/brand/icon.svg", type: "image/svg+xml" },
    { url: "/brand/icon.png", type: "image/png" },
  ],
  apple: "/brand/apple-icon.png",
};

/*
 * The favicon is the company logo from the database (Company Profile → logo, `GET /company-profile`). It is
 * re-read every 5 minutes; `?v=updatedAt` makes browsers drop the old icon once the admin uploads a new one.
 * `FaviconSync` (in AppProviders) swaps it in an open tab right away. Any failure falls back to the built-in icons.
 */
async function loadIcons(): Promise<Metadata["icons"]> {
  try {
    const response = await fetch(`${API_BASE_URL}/company-profile`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return FALLBACK_ICONS;
    const company = (await response.json()) as CompanyProfile;
    const href = companyFaviconHref(company);
    if (!href) return FALLBACK_ICONS;
    return { icon: href, shortcut: href, apple: href };
  } catch {
    return FALLBACK_ICONS;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `${BRAND_NAME} | ${BRAND_TAGLINE}.`,
    description: "Super app - On-demand services and instant consultation",
    icons: await loadIcons(),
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

