import { API_BASE_URL } from '@/lib/api-config';

/** What an admin saved in Settings → "Link share card". Every field empty until they fill one in. */
export interface SiteMeta {
  shareTitle: string | null;
  shareDescription: string | null;
  shareImageUrl: string | null;
  faviconUrl: string | null;
  updatedAt: string | null;
}

export const EMPTY_SITE_META: SiteMeta = { shareTitle: null, shareDescription: null, shareImageUrl: null, faviconUrl: null, updatedAt: null };

/**
 * The site's own address, used to turn `/share-image` into the absolute address a link scraper needs. Facebook and
 * WhatsApp fetch the picture themselves from outside, so a relative path means nothing to them.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://supeer.app';

/** How long a saved value is held before being read again: an admin's change shows within five minutes. */
const META_CACHE_SECONDS = 300;

/**
 * Read on the server while the page's HTML is built, so the title and picture are already in the `<head>` when
 * Facebook, WhatsApp or Discord read it (they never run the page's JavaScript).
 *
 * It never throws: the backend being slow or down must not stop the site rendering, and must not fail the build.
 * In that case the built-in wording and pictures are used, exactly as before this existed.
 */
export async function getSiteMeta(): Promise<SiteMeta> {
  try {
    const response = await fetch(`${API_BASE_URL}/site-meta`, {
      next: { revalidate: META_CACHE_SECONDS },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return EMPTY_SITE_META;
    return { ...EMPTY_SITE_META, ...((await response.json()) as Partial<SiteMeta>) };
  } catch {
    return EMPTY_SITE_META;
  }
}
