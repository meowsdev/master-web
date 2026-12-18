'use client';

import { useEffect, useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supportChatService } from '@/services/support-chat.service';
import { useOpenChatStore } from '@/store/useOpenChatStore';
import { SendSupportMessageInput, SupportMemberRole, SupportMessage } from '@/types/support-chat.types';
import { CHAT_PAGE_SIZE } from './useOrderChat';

// A new support message arrives by socket (supportNotification, useChatNotifications); these clocks are the
// fallback for a dropped connection, not the way messages normally come in.
const OPEN_CHAT_POLL_MS = 20000;
const LIST_POLL_MS = 30000;
const NO_MESSAGES: SupportMessage[] = [];

/* Every query key carries the user id (AGENTS.md §7) so one account never reads another's cache. */

export function useSupportDirectory(userId: string, role: SupportMemberRole, search: string) {
  return useQuery({
    queryKey: ['support-directory', userId, role, search],
    queryFn: () => supportChatService.getDirectory(role, search),
    refetchInterval: LIST_POLL_MS,
  });
}

export const supportUnreadKey = (userId: string | undefined) => ['support-unread', userId];

/**
 * Staff: unread member messages per list (partners, specialists, clients), for the rail's counts. No clock: the
 * backend sends `supportNotification` and `supportRead` to every support-staff account, and a reconnect refreshes
 * it (useChatNotifications).
 */
export function useSupportUnreadForStaff(userId: string | undefined, isEnabled: boolean) {
  return useQuery({
    queryKey: supportUnreadKey(userId),
    queryFn: supportChatService.getUnreadForStaff,
    enabled: Boolean(userId) && isEnabled,
    staleTime: 30_000,
  });
}

/**
 * A partner/client's own thread id and unread count, for the rail's dot. No clock: a staff reply reaches this
 * member as `supportNotification`, and reading their thread refreshes it here.
 */
export function useMySupportThread(userId: string, isEnabled: boolean) {
  return useQuery({
    queryKey: ['support-mine', userId],
    queryFn: supportChatService.getMine,
    enabled: isEnabled,
  });
}

/** Messages of one thread, kept fresh while it is open, and marked read as new ones arrive. */
export function useSupportMessages(userId: string, threadId: string | null) {
  const queryClient = useQueryClient();
  // Pages, each oldest first: the newest page, then each one older than the oldest message of the one before.
  const messagesQuery = useInfiniteQuery({
    // 'paged': never shares a cache entry with the older one-list shape; refreshes by the shorter key still match.
    queryKey: ['support-messages', userId, threadId, 'paged'],
    queryFn: ({ pageParam }) => supportChatService.getMessages(threadId!, { limit: CHAT_PAGE_SIZE, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.length < CHAT_PAGE_SIZE ? undefined : page[0]?.id),
    enabled: threadId !== null,
    refetchInterval: OPEN_CHAT_POLL_MS,
  });
  const pages = messagesQuery.data?.pages;
  const messages = useMemo(() => (pages ? [...pages].reverse().flat() : NO_MESSAGES), [pages]);

  // While this thread is on screen, a new message in it does not ring an alert (useChatNotifications).
  useEffect(() => {
    if (!threadId) return;
    useOpenChatStore.getState().setSupportThreadId(threadId);
    return () => {
      if (useOpenChatStore.getState().supportThreadId === threadId) useOpenChatStore.getState().setSupportThreadId(null);
    };
  }, [threadId]);

  // Read again whenever a newer message arrives (not when older ones are loaded).
  const newestId = messages.at(-1)?.id;
  useEffect(() => {
    if (!threadId || !newestId) return;
    void supportChatService.markRead(threadId).then(() => {
      void queryClient.invalidateQueries({ queryKey: ['support-directory', userId] });
      void queryClient.invalidateQueries({ queryKey: ['support-mine', userId] });
      void queryClient.invalidateQueries({ queryKey: supportUnreadKey(userId) });
    });
  }, [threadId, newestId, userId, queryClient]);

  return {
    messages,
    isLoading: messagesQuery.isLoading,
    older: { hasMore: Boolean(messagesQuery.hasNextPage), isLoading: messagesQuery.isFetchingNextPage, load: () => void messagesQuery.fetchNextPage() },
  };
}

/**
 * Chat ticks (owner, 2026-12-12): how far the other side has read this thread, as an order chat's ticks work. One
 * light read for the whole thread, kept fresh while it is open, so every message of mine can show one tick (sent) or
 * two blue ticks (read) without a request of its own.
 */
export function useSupportReadState(userId: string, threadId: string | null) {
  const { data } = useQuery({
    queryKey: ['support-read-state', userId, threadId],
    queryFn: () => supportChatService.getReadState(threadId!),
    enabled: threadId !== null,
    refetchInterval: OPEN_CHAT_POLL_MS,
    staleTime: 2000,
  });
  return data?.otherReadAt ?? null;
}

export function useSendSupportMessage(userId: string, threadId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: string | SendSupportMessageInput) => supportChatService.sendMessage(threadId!, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['support-messages', userId, threadId] });
      void queryClient.invalidateQueries({ queryKey: ['support-directory', userId] });
    },
  });
}
