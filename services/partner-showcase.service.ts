import { apiClient } from '@/lib/axios';
import type { PartnerShowcase } from './partner-page.service';

/*
 * A partner's own page, read and written by the partner themselves (owner, 2027-01-01).
 *
 * Not `partner-page.service.ts` beside it: that one is the **public** page, fetched on the server with no
 * account and no cookie. This one is the partner signed in, editing what that page says, so it goes through
 * the ordinary signed-in client.
 *
 * It is saved **whole**: whatever is sent replaces what was there, and the backend cleans it first
 * (`partner-marketing/partner-showcase.ts`), so a row that cannot be drawn never reaches the page.
 */
export const partnerShowcaseService = {
  async get(): Promise<PartnerShowcase> {
    const { data } = await apiClient.get<PartnerShowcase>('/partner-page/me/showcase');
    return data;
  },

  async save(showcase: PartnerShowcase): Promise<PartnerShowcase> {
    const { data } = await apiClient.patch<PartnerShowcase>('/partner-page/me/showcase', { showcase });
    return data;
  },
};

export const PARTNER_SHOWCASE_QUERY_KEY = ['partner-my-showcase'] as const;
