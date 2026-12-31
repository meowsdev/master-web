'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatService } from '@/services/chat.service';
import { servicesService, type DiscoverPartnersParams } from '@/services/services.service';
import { catalogService } from '@/services/catalog.service';
import { totalUnread } from '@/types/inbox.types';

/** One minute: a directory of partners does not change while someone is reading it. */
const DIRECTORY_FRESH_MS = 60_000;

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
 * The partner directory, narrowed by whatever is picked.
 *
 * `kind` is always DIGITAL: Home & Field partners are not in the directory yet (owner, 2026-12-31), so
 * "All Partner" and "Digital Service" answer the same thing and the third choice says it is coming.
 */
export function usePartnerDirectory(filters: DiscoverPartnersParams, enabled: boolean) {
  return useQuery({
    queryKey: ['inbox-partners', filters],
    queryFn: () => servicesService.discoverPartners(filters),
    enabled,
    staleTime: DIRECTORY_FRESH_MS,
  });
}

/** The sub-services under one main service: what the second filter offers. */
export function useCategoryServices(categoryId?: string) {
  return useQuery({
    queryKey: ['inbox-category-services', categoryId],
    queryFn: async () => {
      const detail = await catalogService.getMainService(categoryId!);
      return detail.services.map((service) => ({ id: service.id, name: service.name }));
    },
    enabled: Boolean(categoryId),
    staleTime: DIRECTORY_FRESH_MS,
  });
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
