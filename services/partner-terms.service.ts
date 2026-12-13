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
  /** null for the built-in version 1. */
  publishedAt: string | null;
}

export interface MyTerms {
  terms: PartnerTerms;
  acceptedVersion: number | null;
  /** A verified partner who has not accepted the current version yet. */
  needsAcceptance: boolean;
}

export const partnerTermsService = {
  current: async () => (await apiClient.get<PartnerTerms>('/partner-terms/current')).data,
  /** Anyone, logged out too: the terms in force, read-only (Company Info in Support). */
  publicCurrent: async () => (await apiClient.get<PartnerTerms>('/partner-terms/public')).data,
  mine: async () => (await apiClient.get<MyTerms>('/partner-terms/me')).data,
  accept: async (version: number) => (await apiClient.post<MyTerms>('/partner-terms/accept', { version })).data,
  /** Admin: every version, newest first. */
  versions: async () => (await apiClient.get<PartnerTerms[]>('/admin/partner-terms')).data,
  /** Admin: publish a new version (approved partners are asked to accept it on their next visit). */
  publish: async (body: { title: string; sections: TermsSection[] }) => (await apiClient.post<PartnerTerms>('/admin/partner-terms', body)).data,
};
