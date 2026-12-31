import { NextResponse } from 'next/server';
import { partnerPageService, type VisitorHeaders } from '@/services/partner-page.service';

/**
 * A partner's short share link, `supeer.app/r/<code>` (owner, 2026-12-31).
 *
 * Its whole purpose is that a click can be counted **before** the profile is reached: a link pasted into a
 * WhatsApp group cannot be measured any other way. It records the click, then sends the person on to the
 * profile with the visit's id, so the click and the arrival are known to be the same person.
 *
 * A code nobody holds, or a backend that cannot be reached, still lands somewhere sensible: the home page.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const headers = request.headers;

  const visitor: VisitorHeaders = {
    // The visitor's own address and browser, not this server's: the backend counts people, not our machine.
    'x-forwarded-for': headers.get('x-forwarded-for') ?? undefined,
    'user-agent': headers.get('user-agent') ?? undefined,
    referer: headers.get('referer') ?? undefined,
    // Chrome and Safari say so when they are fetching a link ahead of time; the backend leaves those uncounted.
    purpose: headers.get('purpose') ?? undefined,
    'sec-purpose': headers.get('sec-purpose') ?? undefined,
  };

  const clicked = await partnerPageService.click(code, visitor).catch(() => null);
  const site = new URL(request.url);

  if (!clicked?.username) return redirectTo(new URL('/', site));

  const target = new URL(`/p/${clicked.username}`, site);
  if (clicked.visitId) target.searchParams.set('v', clicked.visitId);
  return redirectTo(target);
}

/** `no-store`, so no CDN ever serves one counted click to the next person as well. */
const redirectTo = (url: URL) =>
  NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'no-store' } });
