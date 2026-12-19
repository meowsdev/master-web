'use client';

import { useEffect } from 'react';
import { translate } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';

interface CounselorOrderNotice {
  orderId: string;
  referenceCode?: string | null;
  kind?: 'AUTO' | 'OWN' | 'HANDOVER' | 'REBALANCE';
  /** true for the counselor the order was taken from. */
  removed?: boolean;
}

/**
 * A counselor's open app hears at once when an order becomes theirs (`counselor:order-assigned`): the sound, a popup
 * with "View", and the order list is read again. An order handed away from them only refreshes the list with a note.
 * If the socket is down, the list's own refresh still brings the change in.
 */
export function useCounselorOrderAlerts({ isCounselor, userId, playSound }: { isCounselor: boolean; userId?: string | null; playSound: (type: 'offer') => void }) {
  const queryClient = useQueryClient();
  const selectOrder = useOrderHistoryStore((state) => state.select);

  useEffect(() => {
    if (!isCounselor || !userId) return;
    const socket = getChatSocket();
    if (!socket) return;

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', userId] });
      void queryClient.invalidateQueries({ queryKey: ['order-counselors', userId] });
    };
    const handle = (notice: CounselorOrderNotice) => {
      refresh();
      const label = notice.referenceCode ? ` #${notice.referenceCode}` : '';
      if (notice.removed) {
        toast.info(`${translate('Order')}${label} ${translate('went to another counselor')}`, { duration: 6000 });
        return;
      }
      // Their own new order needs no popup: they just made it.
      if (notice.kind === 'OWN') return;
      playSound('offer');
      toast.success(notice.kind === 'HANDOVER' ? `${translate('An order was handed over to you')}${label}` : `${translate('You have a new order')}${label}`, {
        duration: 10000,
        action: { label: translate('View'), onClick: () => selectOrder(userId, notice.orderId) },
      });
    };

    socket.on('counselor:order-assigned', handle);
    socket.on('connect', refresh);
    return () => {
      socket.off('counselor:order-assigned', handle);
      socket.off('connect', refresh);
    };
  }, [isCounselor, userId, queryClient, playSound, selectOrder]);
}
