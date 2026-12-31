import { NextResponse } from 'next/server';
import { partnerPageService, type VisitorHeaders } from '@/services/partner-page.service';

/**
 * A partner's share link as a person can read it: `supeer.app/pro/<username>` (owner, 2026-12-31).
 *
 * It replaces `supeer.app/r/<code>` as the link a partner hands out. The owner's reason is that the code
 * is a stranger's string that means nothing and never changes, while the name is theirs: **rename the
 * account and the link follows by itself.** `/r/<code>` stays, and is still what a partner who has not
 * set a username gets, so no link already pasted anywhere stops working.
 *
 * It is a redirect and not the page itself on purpose. The page at `/p/<username>` counts an **arrival**;
 * this counts the **click** first and hands the visit's id on, which is the only way "pressed the link"
 * and "actually arrived" can be told apart — the difference that makes a preview bot or an abandoned tab
 * visible in a partner's numbers.
 *
 * The profile opens even when the click cannot be recorded: a number nobody counted is a smaller loss
 * than a share link that leads nowhere.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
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

  const clicked = await partnerPageService.click(username, visitor).catch(() => null);
  const site = new URL(request.url);

  // Whatever the counter said, the person came to read this profile.
  const target = new URL(`/p/${encodeURIComponent(clicked?.username ?? username)}`, site);
  if (clicked?.visitId) target.searchParams.set('v', clicked.visitId);

  // `no-store`, so no CDN ever serves one counted click to the next person as well.
  return NextResponse.redirect(target, { status: 302, headers: { 'Cache-Control': 'no-store' } });
}
