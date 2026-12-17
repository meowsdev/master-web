import { apiClient } from '@/lib/axios';

/** One attempt to pay online, as the app sees it. */
export interface OnlinePaymentStatus {
  /** INITIATED, PAID, FAILED or CANCELLED. */
  status: string;
  amount: number;
  orderId: string | null;
  failReason: string | null;
}

export const PAYMENT_GATEWAY_ON_KEY = ['payment-gateway-on'];

/*
 * Paying online through the gateway (SSLCommerz), beside the office's bKash send money. Everything is the
 * backend's: this only starts a payment and reads how one ended.
 */
export const paymentGatewayService = {
  /** False until the office has put the gateway's store id and password in place: nothing online is offered then. */
  isOn: async () => (await apiClient.get<{ isOn: boolean }>('/payment-gateway/status')).data.isOn,
  start: async (orderId: string, amount: number) =>
    (await apiClient.post<{ tranId: string; gatewayUrl: string }>(`/payment-gateway/orders/${orderId}/start`, { amount })).data,
  status: async (tranId: string) => (await apiClient.get<OnlinePaymentStatus>(`/payment-gateway/payments/${tranId}`)).data,
};
