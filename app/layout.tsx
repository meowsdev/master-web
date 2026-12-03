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
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

