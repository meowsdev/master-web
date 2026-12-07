import { apiClient } from '@/lib/axios';

export interface OrderCounselor {
  id: string;
  name: string | null;
  profilePhoto: string | null;
  /** false: the account is turned off (their orders move to the others by themselves). */
  isActive: boolean;
  /** The admin's "নতুন অর্ডার পাবে না" switch: keeps their orders, gets no new ones. */
  isPaused: boolean;
  /** Orders still being worked on (pending, accepted, in progress, on hold). */
  runningOrders: number;
}

export interface OrderCounselorChange {
  id: string;
  /** AUTO: fewest running orders; OWN: they made it; HANDOVER: staff moved it; REBALANCE: the old account was turned off. */
  kind: 'AUTO' | 'OWN' | 'HANDOVER' | 'REBALANCE';
  reason: string | null;
  createdAt: string;
  from: { id: string; name: string | null } | null;
  to: { id: string; name: string | null } | null;
  actor: { id: string; name: string | null } | null;
}

/* Counselors on orders (backend: order-counselor). The backend repeats every permission check. */
export const orderCounselorService = {
  list: async () => (await apiClient.get<OrderCounselor[]>('/admin/order-counselors')).data,
  setPaused: async (userId: string, isPaused: boolean) => (await apiClient.patch<{ id: string; isPaused: boolean }>(`/admin/order-counselors/${userId}`, { isPaused })).data,
  history: async (orderId: string) => (await apiClient.get<OrderCounselorChange[]>(`/orders/${orderId}/counselor-history`)).data,
  handover: async (orderId: string, counselorId: string, reason?: string) =>
    (await apiClient.put<{ orderId: string; counselorId: string }>(`/orders/${orderId}/counselor`, { counselorId, ...(reason ? { reason } : {}) })).data,
};
