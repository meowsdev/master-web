import { apiClient } from '@/lib/axios';

export type AssignmentMode = 'OFFER' | 'ASSIGN';

export interface AssignablePartner {
  /** The partner profile id the assign call is made with. */
  id: string;
  companyName: string | null;
  rating: number;
  user: { id: string; name: string | null; username: string | null; mobileNumber: string; profilePhoto: string | null };
  /** Why this partner cannot be given the order; null when they can. */
  blockedReason: string | null;
  canAssign: boolean;
  coversUpazila: boolean;
  coversDistrict: boolean;
  hasOpenOffer: boolean;
  /** A company employee ("Permanent" tag; staff only). Missing on an older backend. */
  isCompanyEmployee?: boolean;
}

/** One change of an order's partner (newest first from the API). */
export interface OrderReassignmentEntry {
  id: string;
  mode: AssignmentMode;
  /** OFFERED: the new partner can still accept (until offerExpiresAt). DONE: moved. CLOSED: ended without a change. */
  state: 'OFFERED' | 'DONE' | 'CLOSED';
  offerExpiresAt: string | null;
  from: { partnerId: string; userId: string | null; name: string };
  to: { partnerId: string; userId: string | null; name: string };
  reason: string;
  arrivalLateMin: number | null;
  createdAt: string;
  doneAt: string | null;
}

/* Staff-only. The backend repeats every check (who may receive an order, that it is still unaccepted). */
export const adminOrdersService = {
  getAssignablePartners: async (orderId: string) => (await apiClient.get<AssignablePartner[]>(`/admin/orders/${orderId}/assignable-partners`)).data,

  /**
   * ASSIGN: the chosen partner gets the order at once. OFFER: no partner is chosen; the system offers it to a group at
   * a time (5 by default, best ranked first), the first to accept takes it (offeredCount: how many were asked now).
   * visit: the visit's day and slot; required for an Unassigned (held) order, which has none yet.
   */
  assign: async (orderId: string, partnerId: string | undefined, mode: AssignmentMode, visit?: { scheduledDate: string; timeSlot: string }) =>
    (await apiClient.post<{ orderId: string; partnerId: string | null; mode: AssignmentMode; offeredCount?: number }>(`/admin/orders/${orderId}/assign`, { ...(partnerId ? { partnerId } : {}), mode, ...(visit ?? {}) })).data,

  /** An Unassigned (held) order's next follow-up with the client. */
  setFollowUp: async (orderId: string, date: string, slot: string) =>
    (await apiClient.post<{ orderId: string; followUpAt: string | null }>(`/admin/orders/${orderId}/follow-up`, { date, slot })).data,

  /** A running order nobody reached yet, to another partner: at once (ASSIGN) or when they accept (OFFER). */
  reassign: async (orderId: string, partnerId: string, mode: AssignmentMode, reason: string) =>
    (await apiClient.post<{ orderId: string; partnerId: string; mode: AssignmentMode }>(`/admin/orders/${orderId}/reassign`, { partnerId, mode, reason })).data,

  getReassignments: async (orderId: string) => (await apiClient.get<OrderReassignmentEntry[]>(`/admin/orders/${orderId}/reassignments`)).data,
};
