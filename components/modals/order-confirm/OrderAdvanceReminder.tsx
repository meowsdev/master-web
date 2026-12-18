'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { OrderConfirmNotice, ORDER_CONFIRM_NOTICE_KEY, orderConfirmFlowService } from '@/services/order-confirm-flow.service';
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
 *
 * While it is on screen it says so in the store, so the Order details panel of the open order holds back instead of
 * opening on top of it (owner, 2026-12-18). Without that the "only one panel at a time" rule closed this panel the
 * instant the details opened, which counted as an answer: the client reloaded again and again and was never asked.
 */
export function OrderAdvanceReminder({ enabled }: { enabled: boolean }) {
  const isNoticeOpen = useOrderConfirmFlowStore((state) => state.orderId !== null);
  const setAdvanceReminderOpen = useOrderConfirmFlowStore((state) => state.setAdvanceReminderOpen);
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
  const isAsking = Boolean(enabled && !answered && orderId && notice?.isOn && !isNoticeOpen && isReminderDue());

  return <AdvanceReminderPanel isAsking={isAsking} orderId={orderId} notice={notice} onAnswered={() => setAnswered(true)} setAdvanceReminderOpen={setAdvanceReminderOpen} />;
}

/*
 * Kept apart so the effect that tells the store always runs, whether the panel is asking or not: a hook may not sit
 * behind an early return.
 */
function AdvanceReminderPanel({
  isAsking,
  orderId,
  notice,
  onAnswered,
  setAdvanceReminderOpen,
}: {
  isAsking: boolean;
  orderId: string | null;
  notice: OrderConfirmNotice | undefined;
  onAnswered: () => void;
  setAdvanceReminderOpen: (isOpen: boolean) => void;
}) {
  const queryClient = useQueryClient();
  // The details panel of the open order waits while this is up, and may open again the moment it is answered.
  useEffect(() => {
    setAdvanceReminderOpen(isAsking);
    return () => setAdvanceReminderOpen(false);
  }, [isAsking, setAdvanceReminderOpen]);

  if (!isAsking || !orderId || !notice) return null;

  return (
    <OrderAdvanceOfferPanel
      orderId={orderId}
      notice={notice}
      isDismissible
      onDone={() => {
        markReminded();
        setAdvanceReminderOpen(false);
        onAnswered();
        void queryClient.invalidateQueries({ queryKey: ADVANCE_REMINDER_KEY });
      }}
    />
  );
}
