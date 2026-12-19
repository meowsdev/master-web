import { API_BASE_URL } from '@/lib/api-config';

/*
 * Hands out a picture that lives on the backend as a file of this site's own.
 *
 * Every uploaded picture is saved on the backend, which is another address and sometimes plain http. A browser will
 * not take a favicon from there, and Facebook will not take a share picture from there, so the web server fetches
 * the bytes itself and serves them from https://<this site>/... instead.
 */

const MAX_BYTES = 5 * 1024 * 1024;

/** The backend's origin (http://host:port) from the API base URL, for pictures saved as a path. */
const apiOrigin = () => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return '';
  }
};

/** The picture at this address as a response of our own, or null if there is none or it cannot be read. */
export async function proxyImage(rawUrl: string | null | undefined): Promise<Response | null> {
  const raw = rawUrl?.trim();
  if (!raw) return null;
  try {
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
        // Short: the pages link a versioned address, so this only spares the backend repeated fetches.
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return null;
  }
}

/** Sends the browser to a picture in `public/` instead, when nothing was uploaded. */
export const builtInImage = (request: Request, path: string) =>
  new Response(null, {
    status: 307,
    headers: { Location: new URL(path, request.url).pathname, 'Cache-Control': 'no-store' },
  });
