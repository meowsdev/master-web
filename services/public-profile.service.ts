import { apiClient } from '@/lib/axios';
import { ReceivedReview } from '@/types/review.types';
import type { ProviderLevel } from '@/types/provider-earnings.types';

/** GET /public-profile/:userId: what a chat shows about one of its people (never phone, address or money). */
export interface PublicProfile {
  id: string;
  name: string | null;
  profilePhoto: string | null;
  role: string;
  districtId: number | null;
  upazilaId: number | null;
  /** null for staff. */
  stats: { rating: number; count: number; completedOrders: number; reviews: ReceivedReview[] } | null;
  services: { id: string; name: string; nameBn: string | null; mainServiceId: string; mainServiceName: string }[];
  areas: { districtId: number; upazilaId: number }[];
  /** A provider's level; null (or left out by an older backend) for everyone else. */
  level?: ProviderLevel | null;
}

export const publicProfileService = {
  get: async (userId: string) => (await apiClient.get<PublicProfile>(`/public-profile/${userId}`)).data,
};
