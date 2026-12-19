import { API_BASE_URL } from '@/lib/api-config';
import { builtInImage, proxyImage } from '@/lib/proxy-image';
import { getSiteMeta } from '@/lib/site-meta';

/*
 * The picture a shared link shows (Facebook, WhatsApp, Discord, X), served from this site's own address.
 *
 * In order: the share picture an admin uploaded in Settings, else the company logo, else the brand icon. So a link
 * always carries a picture, and the day an admin uploads a proper 1200x630 card it becomes the big one.
 */
export const dynamic = 'force-dynamic';

const FALLBACK_PATH = '/brand/apple-icon.png';

/** The company logo, which an admin has usually already uploaded, as the stand-in for a share picture. */
async function companyLogo(): Promise<string | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/company-profile`, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    return ((await response.json()) as { logoUrl?: string | null }).logoUrl ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { shareImageUrl } = await getSiteMeta();
  const picture = (await proxyImage(shareImageUrl)) ?? (await proxyImage(await companyLogo()));
  return picture ?? builtInImage(request, FALLBACK_PATH);
}
