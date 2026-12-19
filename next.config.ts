import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  // Browsers ask for /favicon.ico on their own (bookmarks, history, some tabs). /site-icon is the icon an admin
  // uploaded in Settings, and the brand's static icon when they have not uploaded one.
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/site-icon' }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
