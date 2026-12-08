import { apiClient } from '@/lib/axios';

/** The website's information pages (owner, 2026-12-07), in the order Settings lists them; DELETE_ACCOUNT 2026-12-08. */
export type SitePageKey = 'ABOUT' | 'CONTACT' | 'TERMS' | 'PRIVACY' | 'REFUND' | 'DELIVERY' | 'DELETE_ACCOUNT';

export interface SitePageSection {
  heading: string;
  body: string;
}

export interface SitePageContact {
  address: string;
  phone: string;
  email: string;
  hours: string;
}

export interface SitePage {
  key: SitePageKey;
  title: string;
  intro: string;
  sections: SitePageSection[];
  contact: SitePageContact | null;
  updatedAt: string | null;
}

export interface SitePageSummary {
  key: SitePageKey;
  title: string | null;
  updatedAt: string | null;
}

export type SaveSitePageInput = Pick<SitePage, 'title' | 'intro' | 'sections'> & { contact?: SitePageContact };

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/*
 * A page exactly as every screen expects it, whatever the database holds: a missing or non-text field becomes ''
 * (2026-12-08: a Contact Us saved without its email crashed the whole site for everyone on `.trim()`).
 */
export function normalizeSitePage(raw: unknown): SitePage | null {
  if (!raw || typeof raw !== 'object') return null;
  const page = raw as Partial<Record<keyof SitePage, unknown>>;
  const contact = page.contact && typeof page.contact === 'object' ? (page.contact as Partial<Record<keyof SitePageContact, unknown>>) : null;
  return {
    key: page.key as SitePageKey,
    title: text(page.title),
    intro: text(page.intro),
    sections: Array.isArray(page.sections)
      ? page.sections
          .filter((section): section is Record<string, unknown> => Boolean(section) && typeof section === 'object')
          .map((section) => ({ heading: text(section.heading), body: text(section.body) }))
      : [],
    contact: contact ? { address: text(contact.address), phone: text(contact.phone), email: text(contact.email), hours: text(contact.hours) } : null,
    updatedAt: typeof page.updatedAt === 'string' ? page.updatedAt : null,
  };
}

export const sitePagesService = {
  /** Anyone (logged out too): a page as saved, or null when it was never written. */
  getPublic: async (key: SitePageKey) => normalizeSitePage((await apiClient.get<SitePage | ''>(`/site-pages/${key}`)).data),
  list: async () => (await apiClient.get<SitePageSummary[]>('/admin/site-pages')).data,
  /** null (an empty answer) when the page was never written. */
  get: async (key: SitePageKey) => normalizeSitePage((await apiClient.get<SitePage | ''>(`/admin/site-pages/${key}`)).data),
  save: async (key: SitePageKey, input: SaveSitePageInput) => normalizeSitePage((await apiClient.put<SitePage>(`/admin/site-pages/${key}`, input)).data) as SitePage,
};
