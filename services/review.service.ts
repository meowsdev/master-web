import { apiClient } from '@/lib/axios';
import { MyReviews } from '@/types/review.types';

export interface CreateReviewDto {
  orderId: string;
  partnerId?: string;
  clientId?: string;
  clientRating: number;
  partnerRating?: number;
  reviewComment?: string;
  continueWithPartner?: boolean;
}

export const reviewService = {
  createReview: async (dto: CreateReviewDto) => {
    const response = await apiClient.post('/partner-review', dto);
    return response.data;
  },

  /** The signed-in person's own average and latest reviews, with who wrote each. */
  getMyReviews: async () => {
    const response = await apiClient.get<MyReviews>('/partner-review/me/received');
    return response.data;
  },

  getPartnerReviews: async (partnerId: string) => {
    const response = await apiClient.get(
      `/partner-review/partner/${partnerId}`
    );
    return response.data;
  },

  /** Admin: show or hide a client review everywhere (new reviews are public); the partner's rating follows. */
  setVisibility: async (reviewId: string, isPublic: boolean) =>
    (await apiClient.patch<{ id: string; isPublic: boolean }>(`/partner-review/${reviewId}/visibility`, { isPublic })).data,
};
