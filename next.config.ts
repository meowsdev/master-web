import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  // Browsers ask for /favicon.ico on their own (bookmarks, history, some tabs): the brand's static icon.
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/brand/icon.png' }];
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
