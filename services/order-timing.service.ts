import { apiClient } from '@/lib/axios';
import { OrderTimeExtension, OrderTiming, TimeExtensionKind, TimingPhase } from '@/types/order.types';

/** A partner's punctuality over a window (the admin's card and watch list). */
export interface PunctualityStats {
  orders: number;
  onTimeArrivals: number;
  arrivalsCounted: number;
  onTimeFinishes: number;
  finishesCounted: number;
  confirmedNoShows: number;
  avgLateMin: number;
  extensions: number;
  /** 0-100; null with nothing counted yet. */
  score: number | null;
}

export interface PartnerPunctualityReport extends PunctualityStats {
  windowDays: number;
  lateOrders: Array<{
    orderId: string;
    referenceCode: string;
    slotStart: string;
    arrivalLateMin: number;
    workLateMin: number;
    arrivalDisputedAt: string | null;
    arrivalDisputeConfirmed: boolean | null;
    phase: TimingPhase;
  }>;
}

export interface PunctualityWatchRow extends PunctualityStats {
  partnerId: string;
  userId: string | null;
  name: string | null;
  lateOrders: number;
}

/** On-time service: arrival, "did not come", requests for more time, and the admin's punctuality numbers. */
export const orderTimingService = {
  markArrived: async (orderId: string) => (await apiClient.post<OrderTiming | null>(`/orders/${orderId}/arrived`)).data,

  disputeArrival: async (orderId: string) => (await apiClient.post<{ ok: true }>(`/orders/${orderId}/arrival-dispute`)).data,

  resolveArrivalDispute: async (orderId: string, confirmed: boolean) =>
    (await apiClient.patch<{ ok: true }>(`/orders/${orderId}/arrival-dispute`, { confirmed })).data,

  requestExtension: async (orderId: string, body: { kind: TimeExtensionKind; minutes: number; reason: string }) =>
    (await apiClient.post<OrderTimeExtension>(`/orders/${orderId}/time-extensions`, body)).data,

  getExtensions: async (orderId: string) => (await apiClient.get<OrderTimeExtension[]>(`/orders/${orderId}/time-extensions`)).data,

  respondExtension: async (extensionId: string, accept: boolean) =>
    (await apiClient.patch<OrderTimeExtension>(`/orders/time-extensions/${extensionId}`, { accept })).data,

  watchList: async () => (await apiClient.get<PunctualityWatchRow[]>('/admin/punctuality/watch-list')).data,

  /** By the partner's account (user) id. */
  partnerReport: async (partnerUserId: string) =>
    (await apiClient.get<PartnerPunctualityReport>(`/admin/punctuality/partners/${partnerUserId}`)).data,
};
