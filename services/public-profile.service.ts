import { apiClient } from '@/lib/axios';
import { ReceivedReview } from '@/types/review.types';
import type { PartnerLevel } from '@/types/partner-earnings.types';

/** GET /public-profile/:userId: what a chat shows about one of its people (never phone, address or money). */
export interface PublicProfile {
  id: string;
  name: string | null;
  profilePhoto: string | null;
  role: string;
  districtId: number | null;
  upazilaId: number | null;
  /** The number is verified by OTP: the black tick beside the name. Missing on an older backend. */
  isVerified?: boolean;
  /** Paid verification: with isVerified the tick turns blue. Missing on an older backend. */
  isPayVerified?: boolean;
  /** Still in the app. false = logged out, so the tick is faded. Missing on an older backend (treated as in). */
  isLoggedIn?: boolean;
  /** Connected right now, so a notification reaches them: blue dot. false = grey. Missing on an older backend (no dot). */
  isOnline?: boolean;
  /** null for staff. */
  stats: { rating: number; count: number; completedOrders: number; reviews: ReceivedReview[] } | null;
  services: { id: string; name: string; nameBn: string | null; mainServiceId: string; mainServiceName: string }[];
  areas: { districtId: number; upazilaId: number }[];
  /** A partner's level; null (or left out by an older backend) for everyone else. */
  level?: PartnerLevel | null;
  /** Home & Field or Digital, for a partner: a digital one is shown no service area. Missing on an older backend. */
  kind?: 'HOME' | 'DIGITAL' | null;
}

export const publicProfileService = {
  get: async (userId: string) => (await apiClient.get<PublicProfile>(`/public-profile/${userId}`)).data,
};
