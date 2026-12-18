'use client';

import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsService } from '@/services/notifications.service';
import { useAuthStore } from '@/store/useAuthStore';
import { NotificationsPage } from '@/types/notification.types';

export const notificationsKey = (userId: string | undefined) => ['notifications', userId];
export const notificationsUnreadKey = (userId: string | undefined) => ['notifications-unread', userId];

const EMPTY: NotificationsPage = { items: [], hasMore: false, unreadCount: 0 };

/**
 * The bell's count. It needs no clock of its own: the `notification` socket event refreshes it the moment
 * something arrives, and a reconnect picks up whatever came while the connection was down (useChatNotifications).
 */
export function useNotificationUnread() {
  const userId = useAuthStore((state) => state.user?.id);
  const { data } = useQuery({
    queryKey: notificationsUnreadKey(userId),
    queryFn: notificationsService.unreadCount,
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
  return data ?? 0;
}

/** The list behind the bell (newest first), with the two read buttons. Loaded only while the list is open. */
export function useNotifications(isOpen: boolean) {
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: notificationsKey(userId),
    queryFn: () => notificationsService.list(),
    enabled: Boolean(userId) && isOpen,
    staleTime: 10_000,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: notificationsKey(userId) });
    void queryClient.invalidateQueries({ queryKey: notificationsUnreadKey(userId) });
  };

  const markRead = useMutation({
    mutationFn: notificationsService.markRead,
    onSuccess: refresh,
  });
  const markAllRead = useMutation({
    mutationFn: notificationsService.markAllRead,
    onSuccess: refresh,
  });

  return { ...(data ?? EMPTY), isLoading: isLoading && isOpen, markRead, markAllRead };
}

/** Opening an order reads every notification about it, so the bell's count never keeps an already-seen one. */
export function useReadOrderNotifications() {
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  // Stable, so the chat's effect runs when the order changes and not on every render.
  return useCallback(
    (orderId: string) =>
      notificationsService
        .markOrderRead(orderId)
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: notificationsKey(userId) });
          void queryClient.invalidateQueries({ queryKey: notificationsUnreadKey(userId) });
        })
        .catch(() => undefined),
    [queryClient, userId],
  );
}
