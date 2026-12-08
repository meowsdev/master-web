import { apiClient } from '@/lib/axios';

/** What waits for an admin: the rail's red counts. */
export interface AdminRequestCounts {
  status: { total: number; COMPLETED: number; HOLD: number; CANCELLED: number };
  withdrawals: number;
  expenses: number;
  /** Cash due payments waiting (all for an admin, their own for a counselor). Older servers leave it out. */
  dueCash?: number;
  /** Work Complete / Hold / Cancel + costs + cash due payments: the "রিকোয়েস্ট" count. */
  approvals: number;
}

export type PendingRequestType = 'COMPLETED' | 'HOLD' | 'CANCELLED' | 'EXPENSE' | 'DUE_CASH';

/** One waiting request in the "অনুমোদন" list. */
export interface PendingRequest {
  id: string;
  type: PendingRequestType;
  /** Null only for a cash due payment from a provider with no cash order yet. */
  orderId: string | null;
  referenceCode: string | null;
  serviceName: string | null;
  requestedByName: string | null;
  requestedByRole: string | null;
  reason: string;
  amount: number | null;
  createdAt: string;
  /** DUE_CASH: the provider who paid. */
  providerUserId?: string;
}

/** The live socket event `adminRequest`: a new request (popup + counts) or an answered one (counts only). */
export interface AdminRequestAlert {
  kind: 'STATUS' | 'WITHDRAWAL' | 'EXPENSE';
  action: 'CREATED' | 'ANSWERED';
  id: string;
  orderId?: string | null;
  text?: string;
}

/* Admin only. */
export const adminRequestsService = {
  counts: async () => (await apiClient.get<AdminRequestCounts>('/admin/requests/counts')).data,
  pending: async () => (await apiClient.get<PendingRequest[]>('/admin/requests/pending')).data,
};
