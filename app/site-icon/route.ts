import { builtInImage, proxyImage } from '@/lib/proxy-image';
import { getSiteMeta } from '@/lib/site-meta';

/*
 * The browser tab's icon, served from this site's own address (and as /favicon.ico through next.config).
 *
 * The admin may upload one in Settings (owner, 2026-12-19, replacing the 2026-12-06 "always the static file"
 * choice); until they do, it is the brand's own public/brand/icon.png, exactly as before.
 *
 * Browsers keep a favicon for a long time, so the pages link /site-icon?v=<updatedAt>: a new icon is a new address
 * and is fetched at once.
 */
export const dynamic = 'force-dynamic';

const FALLBACK_PATH = '/brand/icon.png';

export async function GET(request: Request) {
  const { faviconUrl } = await getSiteMeta();
  return (await proxyImage(faviconUrl)) ?? builtInImage(request, FALLBACK_PATH);
}
