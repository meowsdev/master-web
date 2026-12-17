'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ORDER_CONFIRM_NOTICE_KEY, orderConfirmFlowService } from '@/services/order-confirm-flow.service';
import { useOrderConfirmFlowStore } from '@/store/useOrderConfirmFlowStore';
import { isReminderDue, markReminded } from './advance-reminder-session';
import { OrderAdvanceOfferPanel } from './OrderAdvanceOfferPanel';

export const ADVANCE_REMINDER_KEY = ['order-advance-reminder'];

/*
 * When a client opens the site or the app and one of their orders is running with money still owed, this asks once
 * whether they would like to pay now (owner, 2026-12-17): paying early is what buys the special support the panel
 * lists. It is asked once a visit — closing it, skipping or paying ends it until they come back or reload.
 *
 * It never asks at all when nothing is owed, the work is finished, or no partner has been arranged yet: the backend
 * only names an order a partner has accepted and that still owes something. The notice panel of a just-placed order
 * comes first; the two never overlap.
 */
export function OrderAdvanceReminder({ enabled }: { enabled: boolean }) {
  const queryClient = useQueryClient();
  const isNoticeOpen = useOrderConfirmFlowStore((state) => state.orderId !== null);
  // Only to redraw once the panel has been answered; what was answered lives in the module above.
  const [answered, setAnswered] = useState(false);

  const { data: notice } = useQuery({
    queryKey: ORDER_CONFIRM_NOTICE_KEY,
    queryFn: orderConfirmFlowService.notice,
    staleTime: 5 * 60 * 1000,
    enabled,
  });
  const { data: running } = useQuery({
    queryKey: ADVANCE_REMINDER_KEY,
    queryFn: orderConfirmFlowService.reminder,
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const orderId = running?.orderId ?? null;
  if (!enabled || answered || !orderId || !notice?.isOn || isNoticeOpen || !isReminderDue()) return null;

  return (
    <OrderAdvanceOfferPanel
      orderId={orderId}
      notice={notice}
      isDismissible
      onDone={() => {
        markReminded();
        setAnswered(true);
        void queryClient.invalidateQueries({ queryKey: ADVANCE_REMINDER_KEY });
      }}
    />
  );
}
