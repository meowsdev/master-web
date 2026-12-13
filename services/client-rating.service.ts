import { apiClient } from '@/lib/axios';

export interface ClientRatingRecord {
  /** null when the partner has not rated this client yet. */
  rating: number | null;
  comment?: string | null;
  /** Who of the partner side sent it (partner or specialist); one rating per order. */
  ratedBy?: { name: string | null; role: string | null; isMe: boolean };
}

export const clientRatingService = {
  get: async (orderId: string) => {
    const response = await apiClient.get<ClientRatingRecord>(`/orders/${orderId}/client-rating`);
    return response.data;
  },

  rate: async (orderId: string, rating: number, comment?: string) => {
    const response = await apiClient.post<ClientRatingRecord>(`/orders/${orderId}/client-rating`, { rating, comment });
    return response.data;
  },
};
