import type { Metadata } from "next";
import { Geist, Geist_Mono, Hind_Siliguri, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import AppProviders from "@/providers/AppProviders";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// supeer.app typography (`--font-brand` in globals.css): Plus Jakarta Sans for Latin text, Hind Siliguri for Bangla.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-bangla",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "super app",
  description: "Super app - On-demand services and instant consultation",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${jakarta.variable} ${hindSiliguri.variable} h-full antialiased`}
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

