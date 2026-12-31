'use client';

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getChatSocket } from '@/lib/socket';
import { chatService } from '@/services/chat.service';
import { Message } from '@/types/chat.types';

export const directChatKey = (conversationId: string | null) => ['direct-chat-messages', conversationId];

/**
 * One Inbox thread's messages, oldest last as the backend sends them, kept live while it is open.
 *
 * **Nothing here ever sends an `orderId`.** A direct thread has no order in it, and the backend refuses
 * a message that claims one ("This chat has no orders in it"). That is the single difference from the
 * order chat, and it is why this hook exists instead of bending `useSuperAppChat`, which is built around
 * a main service and its order tabs.
 */
export function useDirectChatMessages(conversationId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: directChatKey(conversationId),
    queryFn: () => chatService.getMessages(conversationId!),
    enabled: Boolean(conversationId),
    // Reading the thread is what marks it read, so the list beside it is stale the moment this loads.
    staleTime: 0,
  });

  /*
   * The socket tells every chat that something arrived; this one only has to ask again. The shared
   * listener (useChatNotifications) handles the popup and the counts — it is not touched from here.
   */
  useEffect(() => {
    if (!conversationId) return;
    const socket = getChatSocket();
    if (!socket) return;

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: directChatKey(conversationId) });
      void queryClient.invalidateQueries({ queryKey: ['inbox-threads'] });
    };

    socket.on('chatNotification', refresh);
    socket.on('newMessage', refresh);
    return () => {
      socket.off('chatNotification', refresh);
      socket.off('newMessage', refresh);
    };
  }, [conversationId, queryClient]);

  return query;
}

/** Send in a thread. The sent message lands through the same refetch every other one does. */
export function useSendDirectMessage(conversationId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (text: string) =>
      chatService.sendMessage({ conversationId: conversationId!, text }) as Promise<Message>,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: directChatKey(conversationId) });
      void queryClient.invalidateQueries({ queryKey: ['inbox-threads'] });
    },
  });
}
