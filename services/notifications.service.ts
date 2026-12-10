import { apiClient } from '@/lib/axios';
import { NotificationsPage } from '@/types/notification.types';

/* The bell: the signed-in person's own news, with its read marks. Nothing is written back to a notification. */
export const notificationsService = {
  /** The newest first; `before` is the createdAt of the last one shown (scrolling down). */
  list: async (before?: string) =>
    (await apiClient.get<NotificationsPage>('/notifications', { params: before ? { before } : undefined })).data,

  unreadCount: async () => (await apiClient.get<{ unreadCount: number }>('/notifications/unread-count')).data.unreadCount,

  markRead: async (id: string) => (await apiClient.post<{ unreadCount: number }>(`/notifications/${id}/read`)).data,

  markAllRead: async () => (await apiClient.post<{ unreadCount: number }>('/notifications/read-all')).data,

  /** Opening the order itself reads everything said about it. */
  markOrderRead: async (orderId: string) => (await apiClient.post<{ unreadCount: number }>(`/notifications/order/${orderId}/read`)).data,
};
