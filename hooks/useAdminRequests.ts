'use client';

import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { AdminRequestAlert, adminRequestsService } from '@/services/admin-requests.service';
import { translate } from '@/lib/i18n';

export const adminRequestCountsKey = (userId: string | undefined) => ['admin-request-counts', userId] as const;
export const adminPendingRequestsKey = (userId: string | undefined) => ['admin-requests-pending', userId] as const;

/** The rail's red counts (admin only). Live through the socket; the interval only covers a missed event. */
export function useAdminRequestCounts(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: adminRequestCountsKey(userId),
    queryFn: adminRequestsService.counts,
    enabled: Boolean(userId) && enabled,
    refetchInterval: 30000,
  });
}

/** Every waiting Work Complete / Hold / Cancel request and cost claim, oldest first (the "Approvals" tab). */
export function useAdminPendingRequests(userId: string | undefined) {
  return useQuery({
    queryKey: adminPendingRequestsKey(userId),
    queryFn: adminRequestsService.pending,
    enabled: Boolean(userId),
    refetchInterval: 30000,
  });
}

const TITLE: Record<AdminRequestAlert['kind'], string> = {
  STATUS: 'New approval request',
  WITHDRAWAL: 'New withdrawal request',
  EXPENSE: 'New expense review',
  MANUAL_PAYMENT: 'New bKash payment',
};

/**
 * Admin: listens for `adminRequest`. Every event refreshes the counts and the lists; a new request also pops up
 * (with a sound-free toast that opens it). Mount once (the admin rail does).
 */
export function useAdminRequestSocket(userId: string | undefined, enabled: boolean, onOpen: (alert: AdminRequestAlert) => void) {
  const queryClient = useQueryClient();
  // The latest opener, so a new callback each render does not re-subscribe.
  const openRef = useRef(onOpen);
  useEffect(() => {
    openRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    if (!userId || !enabled) return;
    const socket = getChatSocket();
    if (!socket) return;
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: adminRequestCountsKey(userId) });
      void queryClient.invalidateQueries({ queryKey: adminPendingRequestsKey(userId) });
      void queryClient.invalidateQueries({ queryKey: ['admin-withdrawals', userId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', userId] });
    };
    const handle = (alert: AdminRequestAlert) => {
      refresh();
      if (alert.action !== 'CREATED') return;
      toast.warning(translate(TITLE[alert.kind]), {
        description: alert.text,
        duration: 15000,
        action: { label: translate('View'), onClick: () => openRef.current(alert) },
      });
    };
    socket.on('adminRequest', handle);
    // Requests that came while the connection was down are counted as soon as it is back.
    socket.on('connect', refresh);
    return () => {
      socket.off('adminRequest', handle);
      socket.off('connect', refresh);
    };
  }, [userId, enabled, queryClient]);
}
