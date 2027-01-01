import { API_BASE_URL } from '@/lib/api-config';
import type { PartnerLevel } from '@/types/partner-earnings.types';

/**
 * The partner's public profile page and their share link (`master-backend/src/modules/partner-marketing`).
 *
 * Not `public-profile.service.ts` beside it: that one is the profile card **inside** the app, which needs an
 * account and only opens for somebody you share an order or a chat with. This is the page an address bar
 * reaches with nobody signed in, so it carries far less -- no number, no address, no money.
 *
 * **Every call made from the server forwards the visitor's own headers.** Without them the backend sees the
 * website's server instead of the person: one visitor key for every visitor, and not one preview fetcher
 * filtered out.
 */

export interface PartnerPageSkill {
  id: string;
  name: string;
  nameBn: string | null;
  categoryId: string;
  /** Only an uploaded picture; empty is a skeleton, never a stand-in icon. */
  imageUrl: string | null;
  basePrice: number;
  /** One price, or a price that depends on how much work there turns out to be. */
  isFixedPrice: boolean;
}

/** What a partner put on their page themselves. `VIDEO` and `AUDIO` are always YouTube links. */
export type PartnerWorkKind = 'VIDEO' | 'AUDIO' | 'PROJECT';

export interface PartnerWork {
  kind: PartnerWorkKind;
  title: string;
  text: string;
  url: string | null;
}

export interface PartnerShowcase {
  about: string;
  introVideoUrl: string | null;
  works: PartnerWork[];
  links: { label: string; url: string }[];
}

export const EMPTY_PARTNER_SHOWCASE: PartnerShowcase = {
  about: '',
  introVideoUrl: null,
  works: [],
  links: [],
};

export interface PartnerPageReview {
  id: string;
  rating: number;
  comment: string | null;
  at: string | null;
  /** The client's first name alone, as every review list in the app names a reviewer. */
  reviewerName: string;
  reviewerPicture: string | null;
  /** The main service the review was given on; null on an order whose service is gone. */
  serviceName: string | null;
  serviceNameBn: string | null;
}

export interface PartnerPage {
  userId: string;
  username: string | null;
  name: string | null;
  companyName: string | null;
  profilePhoto: string | null;
  bio: string | null;
  kind: 'HOME' | 'DIGITAL';
  rating: number;
  /** The badge clients read: New partner / Level 1 / Level 2 / Top rated. */
  level: PartnerLevel;
  completedOrders: number;
  experienceYears: number;
  isAvailable: boolean;
  isVerified: boolean;
  isPayVerified: boolean;
  /** Their app or page is open with working data, so a message reaches them now. */
  isOnline: boolean;
  memberSince: string;
  skills: PartnerPageSkill[];
  /** Their own words, their video and their work. Everything empty when they have written nothing yet. */
  showcase: PartnerShowcase;
  reviewCount: number;
  reviews: PartnerPageReview[];
  /** Null when the visit was not counted: a preview fetcher, a prefetch, or a write that failed. */
  visitId: string | null;
}

/** The headers that say who is really visiting, read off the incoming request and passed straight through. */
export interface VisitorHeaders {
  'x-forwarded-for'?: string;
  'user-agent'?: string;
  referer?: string;
  purpose?: string;
  'sec-purpose'?: string;
}

const forwarded = (visitor: VisitorHeaders): HeadersInit =>
  Object.fromEntries(Object.entries(visitor).filter(([, value]) => Boolean(value))) as HeadersInit;

export const partnerPageService = {
  /** The profile, and the arrival counted with it. `visitId` is the click's row, when there was a click. */
  async get(username: string, visitor: VisitorHeaders, visitId?: string): Promise<PartnerPage | null> {
    const query = visitId ? `?v=${encodeURIComponent(visitId)}` : '';
    const response = await fetch(`${API_BASE_URL}/partner-page/${encodeURIComponent(username)}${query}`, {
      cache: 'no-store',
      headers: forwarded(visitor),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return (await response.json()) as PartnerPage;
  },

  /** The short link was pressed: counts it and says where it goes. */
  async click(
    code: string,
    visitor: VisitorHeaders,
  ): Promise<{ visitId: string | null; username: string | null } | null> {
    const response = await fetch(`${API_BASE_URL}/partner-page/clicks/${encodeURIComponent(code)}`, {
      method: 'POST',
      cache: 'no-store',
      headers: forwarded(visitor),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return (await response.json()) as { visitId: string | null; username: string | null };
  },
};
