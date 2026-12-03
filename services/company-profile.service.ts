import { apiClient } from '@/lib/axios';
import type { CompanyShowcase } from '@/lib/company-showcase';

/** The company's public profile: what customers, technicians and providers see in their Support chat. */
export interface CompanyProfile {
  name: string | null;
  tagline: string | null;
  bio: string | null;
  logoUrl: string | null;
  /** The Support drawer's sections; null (or left out by an older backend) until an admin saves them. */
  showcase?: CompanyShowcase | null;
  updatedAt: string | null;
}

/** A field left out stays as it is; an empty string clears it. `showcase` is sent whole. */
export type CompanyProfileInput = Partial<Record<'name' | 'tagline' | 'bio' | 'logoUrl', string>> & { showcase?: CompanyShowcase };

export const COMPANY_PROFILE_QUERY_KEY = ['company-profile'] as const;

export const companyProfileService = {
  get: async () => (await apiClient.get<CompanyProfile>('/company-profile')).data,
  /** ADMIN only. */
  update: async (input: CompanyProfileInput) => (await apiClient.patch<CompanyProfile>('/admin/company-profile', input)).data,
};

export type ReviewSource = 'PLAY_STORE' | 'APP_STORE';

/** A Google Play / App Store review the admin copied onto the company profile. */
export interface CompanyReview {
  id: string;
  reviewerName: string;
  reviewerPhotoUrl: string | null;
  /** 1 to 5. */
  rating: number;
  text: string;
  source: ReviewSource;
  /** When it was posted on the store (ISO date). */
  reviewedAt: string;
}

export interface CompanyReviewInput {
  reviewerName: string;
  /** Empty string = no picture. */
  reviewerPhotoUrl: string;
  rating: number;
  text: string;
  source: ReviewSource;
  /** yyyy-mm-dd or a full ISO date. */
  reviewedAt: string;
}

export const COMPANY_REVIEWS_QUERY_KEY = ['company-reviews'] as const;

export const companyReviewsService = {
  list: async () => (await apiClient.get<CompanyReview[]>('/company-profile/reviews')).data,
  /** ADMIN only, as are update and remove. */
  create: async (input: CompanyReviewInput) => (await apiClient.post<CompanyReview>('/admin/company-profile/reviews', input)).data,
  update: async (id: string, input: Partial<CompanyReviewInput>) => (await apiClient.patch<CompanyReview>(`/admin/company-profile/reviews/${id}`, input)).data,
  remove: async (id: string) => (await apiClient.delete<{ id: string }>(`/admin/company-profile/reviews/${id}`)).data,
};
