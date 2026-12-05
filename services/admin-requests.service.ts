import { apiClient } from '@/lib/axios';

/** What waits for an admin: the rail's red counts. */
export interface AdminRequestCounts {
  status: { total: number; COMPLETED: number; HOLD: number; CANCELLED: number };
  withdrawals: number;
  expenses: number;
  /** Work Complete / Hold / Cancel + costs: the "অনুমোদন" icon's count. */
  approvals: number;
}

export type PendingRequestType = 'COMPLETED' | 'HOLD' | 'CANCELLED' | 'EXPENSE';

/** One waiting request in the "অনুমোদন" list. */
export interface PendingRequest {
  id: string;
  type: PendingRequestType;
  orderId: string;
  referenceCode: string;
  serviceName: string | null;
  requestedByName: string | null;
  requestedByRole: string | null;
  reason: string;
  amount: number | null;
  createdAt: string;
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
