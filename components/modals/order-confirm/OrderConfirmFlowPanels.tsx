'use client';

import { useQuery } from '@tanstack/react-query';
import { ORDER_CONFIRM_NOTICE_KEY, orderConfirmFlowService } from '@/services/order-confirm-flow.service';
import { useOrderConfirmFlowStore } from '@/store/useOrderConfirmFlowStore';
import { OrderNoticePanel } from './OrderNoticePanel';

/*
 * The notice that follows a confirmed order (owner, 2026-12-17): it opens the moment the order is placed, before
 * anything else, and the client goes on by agreeing or by closing it. The order stands either way. Mounted once, next to the app's other panels; it shows
 * nothing until an order is placed, and nothing at all when an admin has switched it off in Settings.
 */
export function OrderConfirmFlowPanels() {
  const orderId = useOrderConfirmFlowStore((state) => state.orderId);
  const orderKind = useOrderConfirmFlowStore((state) => state.orderKind);
  const close = useOrderConfirmFlowStore((state) => state.close);
  const { data: notice } = useQuery({
    queryKey: ORDER_CONFIRM_NOTICE_KEY,
    queryFn: orderConfirmFlowService.notice,
    staleTime: 5 * 60 * 1000,
    enabled: orderId !== null,
  });

  if (!orderId || !notice || !notice.isOn) return null;
  return <OrderNoticePanel orderId={orderId} orderKind={orderKind} notice={notice} onAgreed={close} onDismiss={close} />;
}
