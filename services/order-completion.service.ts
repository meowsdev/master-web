import { apiClient } from '@/lib/axios';

export type CompletionPaymentMode = 'CASH' | 'ONLINE';
export type OnlinePaymentMethod = 'BKASH' | 'NAGAD' | 'CARD';

export interface FinishRevisionRequest {
  reason: string;
  wasQualityIssue: boolean;
  paymentMode?: CompletionPaymentMode;
  /** Parts / costs of the extra charges billed in this revision; they go to an admin for approval. */
  expenses?: Array<{ label: string; amount: number }>;
}

export const orderCompletionService = {
  /** Provider: the work is done; cash closes the order, online waits for the customer. */
  complete: async (orderId: string, paymentMode: CompletionPaymentMode, tipAmount?: number, expenses?: Array<{ label: string; amount: number }>, note?: string) => {
    const response = await apiClient.post(`/orders/${orderId}/complete`, { paymentMode, tipAmount, ...(expenses ? { expenses } : {}), ...(note ? { note } : {}) });
    return response.data;
  },

  /**
   * Provider: the revision (re-work) is done, with why it came back. Nothing due: the order closes again with
   * no new payment. Extra charges added during the revision: `paymentMode` says how the customer pays them.
   */
  finishRevision: async (orderId: string, body: FinishRevisionRequest) => {
    const response = await apiClient.post(`/orders/${orderId}/finish-revision`, body);
    return response.data;
  },

  /** Customer: pay part of the bill early. The backend checks the amount against what is due. */
  payAdvance: async (orderId: string, amount: number, method: OnlinePaymentMethod) => {
    const response = await apiClient.post<{ advancePaid: number; dueAmount: number }>(`/orders/${orderId}/advance-payment`, { amount, method });
    return response.data;
  },

  /** Customer: Accept & Pay. The backend charges the due amount plus tip. */
  payOnline: async (orderId: string, method: OnlinePaymentMethod, tipAmount: number) => {
    const response = await apiClient.post(`/orders/${orderId}/pay-online`, { method, tipAmount });
    return response.data;
  },
};
