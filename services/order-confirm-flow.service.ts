import { apiClient } from '@/lib/axios';

/** The words of both panels a client sees after confirming an order, as an admin wrote them. */
export interface OrderConfirmNotice {
  isOn: boolean;
  advanceTitle: string;
  advanceLead: string;
  benefits: string[];
  payLabel: string;
  skipLabel: string;
  noticeTitle: string;
  noticeLead: string;
  /** The points a Home & Field client agrees to. */
  points: string[];
  /** The points a Digital client agrees to (owner, 2026-12-29): each kind has its own list. */
  digitalPoints: string[];
  agreeLabel: string;
}

/** What one order's advance panel may offer. */
export interface OrderAdvanceOffer {
  orderId: string;
  /** false: nothing may be paid (an order still waiting for a partner to be arranged). */
  canPay: boolean;
  reason: string | null;
  /** What the amount box starts with: the whole bill, or the admin's amount while there is no price. */
  suggestedAmount: number;
  maxAmount: number;
  isPricePending: boolean;
  totalPrice: number;
  dueAmount: number;
  hasAgreedToNotice: boolean;
}

export interface OrderConfirmSettings {
  notice: OrderConfirmNotice;
  pricePendingAdvance: number;
  pricePendingAdvanceMax: number;
}

export const ORDER_CONFIRM_NOTICE_KEY = ['order-confirm-notice'];

export const orderConfirmFlowService = {
  notice: async () => (await apiClient.get<OrderConfirmNotice>('/order-confirm-flow/notice')).data,
  offer: async (orderId: string) => (await apiClient.get<OrderAdvanceOffer>(`/order-confirm-flow/orders/${orderId}/advance-offer`)).data,
  /** The client's running order the payment reminder should ask about when they open the app, or null. */
  reminder: async () => (await apiClient.get<{ orderId: string; referenceCode: string } | null>('/order-confirm-flow/advance-reminder')).data,
  agree: async (orderId: string) => (await apiClient.post<{ agreedAt: string }>(`/order-confirm-flow/orders/${orderId}/agree`)).data,
  /** Admin only. */
  settings: async () => (await apiClient.get<OrderConfirmSettings>('/order-confirm-flow/settings')).data,
  saveSettings: async (input: { notice: OrderConfirmNotice; pricePendingAdvance: number; pricePendingAdvanceMax: number }) =>
    (await apiClient.put<OrderConfirmSettings>('/order-confirm-flow/settings', input)).data,
};
