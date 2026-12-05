import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  // Browsers ask for /favicon.ico on their own (bookmarks, history, some tabs): it is the company logo too.
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/company-icon' }];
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
