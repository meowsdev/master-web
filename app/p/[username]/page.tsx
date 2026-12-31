import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { SuperAppShell } from '@/components/super-app/SuperAppShell';
import { BRAND_NAME } from '@/lib/brand';
import { SITE_URL } from '@/lib/site-meta';
import { partnerPageService, type VisitorHeaders } from '@/services/partner-page.service';

/*
 * A partner's public profile at its own address, `/p/<username>` (owner, 2026-12-31): the page they share to
 * market themselves, opened by anybody, with no account.
 *
 * Rendered on the server every time, for two reasons: Facebook and WhatsApp read the `<head>` without running
 * any JavaScript, and the visit is counted while the page is built -- so a visitor with JavaScript off still
 * counts, and no second round trip is spent on counting.
 */
export const dynamic = 'force-dynamic';

/** The visitor's own address and browser, forwarded so the backend counts people, not this server. */
async function visitorHeaders(): Promise<VisitorHeaders> {
  const incoming = await headers();
  return {
    'x-forwarded-for': incoming.get('x-forwarded-for') ?? undefined,
    'user-agent': incoming.get('user-agent') ?? undefined,
    referer: incoming.get('referer') ?? undefined,
    purpose: incoming.get('purpose') ?? undefined,
    'sec-purpose': incoming.get('sec-purpose') ?? undefined,
  };
}

type PageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ v?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  /*
   * The preview fetchers land here, and this call is not counted: they send their own user agent
   * (`facebookexternalhit` and the rest), which the backend leaves out of the numbers.
   */
  const profile = await partnerPageService.get(username, await visitorHeaders()).catch(() => null);
  if (!profile) return { title: `${BRAND_NAME}` };

  const name = profile.companyName || profile.name || username;
  const title = `${name} | ${BRAND_NAME}`;
  const description =
    profile.bio ||
    `${name} on ${BRAND_NAME}: ${profile.completedOrders} jobs completed${
      profile.rating > 0 ? `, rated ${profile.rating.toFixed(1)} out of 5` : ''
    }.`;
  const url = `${SITE_URL}/p/${username}`;
  // Their own photo if they have one, else the site's card, so a shared link is never a bare link.
  const image = profile.profilePhoto || '/share-image';

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'profile', url, siteName: BRAND_NAME, title, description, images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function Page({ params, searchParams }: PageProps) {
  const [{ username }, { v }] = await Promise.all([params, searchParams]);
  const profile = await partnerPageService.get(username, await visitorHeaders(), v).catch(() => null);
  if (!profile) notFound();

  /*
   * The app itself, with this profile in the middle (owner, 2027-01-01). Not a page of its own: a visitor
   * who follows a share link must see the very same thing they would see at supeer.app -- the same rail,
   * the same service list with its search and filters, the same drawers -- so there is nothing here to
   * fall out of step with the app, and nothing to tell them they are somewhere else.
   */
  return <SuperAppShell publicPartner={profile} />;
}
