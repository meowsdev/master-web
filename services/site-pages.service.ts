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

export const sitePagesService = {
  /** Anyone (logged out too): a page as saved, or null when it was never written. */
  getPublic: async (key: SitePageKey) => ((await apiClient.get<SitePage | ''>(`/site-pages/${key}`)).data || null) as SitePage | null,
  list: async () => (await apiClient.get<SitePageSummary[]>('/admin/site-pages')).data,
  /** null (an empty answer) when the page was never written. */
  get: async (key: SitePageKey) => ((await apiClient.get<SitePage | ''>(`/admin/site-pages/${key}`)).data || null) as SitePage | null,
  save: async (key: SitePageKey, input: SaveSitePageInput) => (await apiClient.put<SitePage>(`/admin/site-pages/${key}`, input)).data,
};
