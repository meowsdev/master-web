import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /*
   * The server does not typecheck while it builds -- GitHub already did (owner's deploy, 2027-01-01).
   *
   * `.github/workflows/ci-cd.yml` runs `tsc --noEmit -p .`, then lint, then a full build, and the deploy
   * job carries `needs: check`, so nothing reaches EC2 that has not passed all three on a runner with room
   * to spare. Running tsc a third time on the server gains nothing and costs everything: Turbopack still
   * holds the compile's memory when tsc starts beside it, and the kernel killed the build there
   * (`Running TypeScript` -> `Killed`, exit 137). `--max-old-space-size` in scripts/deploy.sh cannot save
   * it, because that caps V8's heap and not Turbopack's own native memory.
   *
   * This skips the **check**, never the types: `npm run typecheck` is the same command for anyone, and CI
   * runs it on every push. Undo by deleting these four lines, once the server has the memory for it.
   */
  typescript: { ignoreBuildErrors: true },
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
