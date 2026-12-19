import { apiClient } from '@/lib/axios';

/** What a shared link shows, and the browser tab's icon. Every field empty until an admin fills one in. */
export interface SiteMeta {
  shareTitle: string | null;
  shareDescription: string | null;
  shareImageUrl: string | null;
  faviconUrl: string | null;
  updatedAt: string | null;
}

export type SiteMetaInput = Partial<Record<keyof Omit<SiteMeta, 'updatedAt'>, string>>;

export const SITE_META_KEY = ['site-meta'];

export const siteMetaService = {
  get: async () => (await apiClient.get<SiteMeta>('/site-meta')).data,
  /** ADMIN: a field left out stays as it is, an empty string goes back to the built-in one. */
  save: async (body: SiteMetaInput) => (await apiClient.patch<SiteMeta>('/admin/site-meta', body)).data,
};
