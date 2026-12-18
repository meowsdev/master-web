'use client';

import { useQuery } from '@tanstack/react-query';
import { chatService } from '@/services/chat.service';
import { useAuthStore } from '@/store/useAuthStore';
import { ChatUnread } from '@/types/chat.types';

const EMPTY: ChatUnread = { orders: {}, total: 0 };

export const chatUnreadKey = (userId: string | undefined) => ['chat-unread', userId];

/**
 * The signed-in person's unread chat messages, per order. It needs no clock of its own: `chatNotification`,
 * `chatRead` and a reconnect all refresh it (useChatNotifications), and reading a chat refreshes it here.
 */
export function useChatUnread(): ChatUnread & { isLoaded: boolean } {
  const userId = useAuthStore((state) => state.user?.id);
  const { data } = useQuery({
    queryKey: chatUnreadKey(userId),
    queryFn: chatService.getUnread,
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
  return { ...(data ?? EMPTY), isLoaded: data !== undefined };
}

/** Unread messages of one order for the signed-in person (0 when none). */
export function useOrderUnreadCount(orderId: string) {
  return useChatUnread().orders[orderId]?.count ?? 0;
}
