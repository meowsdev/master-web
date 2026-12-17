'use client';

import { useEffect } from 'react';
import { useOrderConfirmFlowStore } from '@/store/useOrderConfirmFlowStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useSidePanelPresence } from '@/store/useSidePanelPresence';

/**
 * From here the chat and a side panel fit next to each other: the same 1400px as SIDE_PANEL_RESERVE_CLASS, below which
 * a panel covers the chat. (It was 768px, so tablets and laptops opened a panel straight over the order they chose.)
 */
const WIDE_SCREEN_QUERY = '(min-width: 1400px)';

/**
 * The "Order details" side panel of one order. Opening an order on a wide screen shows its details on the
 * right at once; on a phone, tablet or small laptop the panel would cover the chat, so it opens only from the header. Moving to
 * another order closes whatever panel the previous one had open.
 *
 * One thing comes first: the notice of a just-confirmed order (owner, 2026-12-17). The chat of a new order opens in
 * the same breath as that notice, and the details panel would land on top of it before the client could read a word.
 * So the details wait, and open by themselves the moment the notice is answered.
 */
export function useOrderDetailsPanel(orderId: string) {
  const kind = useOrderPanelStore((state) => state.kind);
  const openOrderId = useOrderPanelStore((state) => state.orderId);
  const open = useOrderPanelStore((state) => state.open);
  const close = useOrderPanelStore((state) => state.close);
  const isNoticeOpen = useOrderConfirmFlowStore((state) => state.orderId !== null);
  // A panel that must be answered first (an unfinished profile) is never covered by the details panel either.
  const isBlocked = useSidePanelPresence((state) => state.blockingCount > 0);

  useEffect(() => {
    if (isNoticeOpen || isBlocked) return;
    if (window.matchMedia(WIDE_SCREEN_QUERY).matches) open(orderId, 'orderDetails');
    return close;
  }, [orderId, open, close, isNoticeOpen, isBlocked]);

  return {
    isOpen: kind === 'orderDetails' && openOrderId === orderId,
    open: () => open(orderId, 'orderDetails'),
    close,
  };
}
