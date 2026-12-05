import { API_BASE_URL } from '@/lib/api-config';

/*
 * The favicon, served from the site's own address (`/company-icon`, and `/favicon.ico` through next.config).
 *
 * The company logo lives on the backend (another origin, sometimes http, its address saved at upload time). Firefox
 * shows such an icon, but Chrome, Edge, Safari and Android browsers often do not: a cross-origin or http icon on an
 * https page is blocked or never refreshed. So the web server fetches the logo itself and hands the bytes out as its
 * own file. No logo, or the backend cannot be reached: the built-in icon (public/brand/icon.png).
 *
 * Browsers keep a favicon for a long time; the pages link `/company-icon?v=<profile updatedAt>`, so a new logo is a
 * new address and is fetched at once.
 */
export const dynamic = 'force-dynamic';

const FALLBACK_PATH = '/brand/icon.png';
const MAX_BYTES = 2 * 1024 * 1024;

/** The backend's origin (http://host:port) from the API base URL, for logos saved as a path. */
const apiOrigin = () => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return '';
  }
};

async function fetchLogo(): Promise<Response | null> {
  const profile = await fetch(`${API_BASE_URL}/company-profile`, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
  if (!profile.ok) return null;
  const { logoUrl } = (await profile.json()) as { logoUrl?: string | null };
  const raw = logoUrl?.trim();
  if (!raw) return null;

  const url = new URL(raw, apiOrigin() || undefined);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const image = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  const type = image.headers.get('content-type') ?? '';
  if (!image.ok || !type.startsWith('image/')) return null;
  const bytes = await image.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) return null;

  return new Response(bytes, {
    headers: {
      'Content-Type': type,
      // A short cache: a page always links a versioned address, so this only spares the backend repeated fetches.
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function GET(request: Request) {
  try {
    const logo = await fetchLogo();
    if (logo) return logo;
  } catch {
    // Backend down or a bad logo address: the built-in icon below.
  }
  const fallback = new URL(FALLBACK_PATH, request.url);
  return new Response(null, { status: 307, headers: { Location: fallback.pathname, 'Cache-Control': 'no-store' } });
}
