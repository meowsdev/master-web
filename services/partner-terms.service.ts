import { apiClient } from '@/lib/axios';

export interface TermsSection {
  heading: string;
  points: string[];
}

/** One version of the partner terms (conduct and liability). Published versions are never edited. */
export interface PartnerTerms {
  version: number;
  title: string;
  sections: TermsSection[];
  publishedAt: string;
}

export interface MyTerms {
  /** null until an admin has published terms: the text comes only from the database (owner, 2026-12-17). */
  terms: PartnerTerms | null;
  acceptedVersion: number | null;
  /** A verified partner who has not accepted the current version yet. */
  needsAcceptance: boolean;
}

/*
 * No terms published: the API answers with an empty body, which axios hands over as '' — neither null nor an
 * object, so `data?.sections` would still blow up. Everything here gives back a real PartnerTerms or null.
 */
const asTerms = (data: unknown): PartnerTerms | null =>
  data && typeof data === 'object' && Array.isArray((data as PartnerTerms).sections) ? (data as PartnerTerms) : null;

export const partnerTermsService = {
  current: async () => asTerms((await apiClient.get<PartnerTerms | null>('/partner-terms/current')).data),
  /** Anyone, logged out too: the terms in force, read-only (Company Info in Support). */
  publicCurrent: async () => asTerms((await apiClient.get<PartnerTerms | null>('/partner-terms/public')).data),
  mine: async () => {
    const data = (await apiClient.get<MyTerms>('/partner-terms/me')).data;
    return { ...data, terms: asTerms(data.terms) };
  },
  accept: async (version: number) => (await apiClient.post<MyTerms>('/partner-terms/accept', { version })).data,
  /** Admin: every version, newest first. */
  versions: async () => (await apiClient.get<PartnerTerms[]>('/admin/partner-terms')).data,
  /** Admin: publish a new version (approved partners are asked to accept it on their next visit). */
  publish: async (body: { title: string; sections: TermsSection[] }) => (await apiClient.post<PartnerTerms>('/admin/partner-terms', body)).data,
};
