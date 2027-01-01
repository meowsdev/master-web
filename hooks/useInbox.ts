'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatService } from '@/services/chat.service';
import { totalUnread } from '@/types/inbox.types';

/**
 * The person's own Inbox threads, newest first, with their unread total for the rail.
 *
 * `enabled` is how a signed-out visitor is kept out: the whole Inbox needs an account (owner,
 * 2026-12-31), so the call is never made rather than made and refused.
 */
export function useInboxThreads(enabled: boolean) {
  const query = useQuery({
    queryKey: ['inbox-threads'],
    queryFn: () => chatService.getDirectThreads(),
    enabled,
    staleTime: 10_000,
  });

  const threads = useMemo(() => query.data ?? [], [query.data]);

  return { threads, unread: totalUnread(threads), isLoading: query.isLoading, refetch: query.refetch };
}

/**
 * Open (or re-open) the client's thread with one partner. Idempotent, so tapping a partner twice lands
 * in the same thread rather than making a second one.
 */
export function useOpenDirectThread() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ partnerId, serviceId }: { partnerId: string; serviceId?: string }) =>
      chatService.openDirectThread(partnerId, serviceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['inbox-threads'] });
    },
  });
}
