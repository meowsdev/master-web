import { apiClient } from '@/lib/axios';

/** What the browser hands over when a person agrees to be notified with the app closed. */
export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export const pushService = {
  /** This site's public key, or null when push is off on the server. Open to guests too. */
  publicKey: async () =>
    (await apiClient.get<{ publicKey: string | null }>('/push/public-key')).data.publicKey,
  subscribe: async (body: PushSubscriptionInput) =>
    (await apiClient.post('/push/subscribe', body)).data,
  /** No address: every browser of mine stops being notified. */
  unsubscribe: async (endpoint?: string) =>
    (await apiClient.delete('/push/subscribe', { data: { endpoint } })).data,
};
