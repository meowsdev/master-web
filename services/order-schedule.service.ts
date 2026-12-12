import { apiClient } from '@/lib/axios';
import { OrderScheduleChange } from '@/types/order-schedule.types';

/** Changing an order's visit day / time, from the chat's + menu (owner, 2026-12-10). */
export const orderScheduleService = {
  /** The hour windows a change can be moved to (8 AM - 8 PM), served so nothing is hard-coded here. */
  options: async () => (await apiClient.get<{ hourSlots: string[] }>('/orders/schedule-change/options')).data,

  list: async (orderId: string) => (await apiClient.get<OrderScheduleChange[]>(`/orders/${orderId}/schedule-changes`)).data,

  /** `timeSlot` is left out on a digital order: only its delivery deadline day moves. */
  request: async (orderId: string, body: { scheduledDate: string; timeSlot?: string; reason?: string }) =>
    (await apiClient.post<OrderScheduleChange>(`/orders/${orderId}/schedule-changes`, body)).data,

  respond: async (changeId: string, body: { approve: boolean; note?: string }) =>
    (await apiClient.patch<OrderScheduleChange>(`/orders/schedule-changes/${changeId}`, body)).data,
};
