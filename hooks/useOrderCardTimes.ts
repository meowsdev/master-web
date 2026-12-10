import { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ordersService } from '@/services/orders.service';
import { expenseClaimService } from '@/services/expense-claim.service';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { useOrderTiming } from '@/hooks/useOrderTiming';
import { useOrderScheduleChange } from '@/hooks/useOrderScheduleChange';
import { openRevision } from '@/lib/revision';
import { Order, OrderStatusRequestEntry } from '@/types/order.types';

const toTime = (isoDate?: string | null) => (isoDate ? new Date(isoDate).getTime() : 0);
const latest = (...dates: (string | null | undefined)[]) => Math.max(0, ...dates.map(toTime));

/** A card on the order's timeline: where it sits (its last activity) and what it renders. */
export interface TimedCard {
  key: string;
  at: number;
  node: ReactNode;
}

/**
 * When each live card of an order tab (price, timing, rating, revision, costs, status reasons) last changed, so it
 * sits among the messages at that moment, the way WhatsApp reads. A new action on a card (a new quote, "arrived",
 * a time request, a cost claim, a status change) gives it a new time, and it comes back to the bottom.
 * The queries share their cache with the cards themselves, so nothing extra is fetched.
 * A card with no known time stays at the bottom, where it was before.
 */
export function useOrderCardTimes(order: Order, userId: string, options: { withExpenses?: boolean; withStatusRequests?: boolean } = {}) {
  const { quotes } = useOrderQuotes(order, userId);
  const { extensions } = useOrderTiming(order, userId);
  const { changes: scheduleChanges } = useOrderScheduleChange(order, userId);

  const { data: expenseClaims = [] } = useQuery({
    queryKey: ['expense-claims', userId, order.id],
    queryFn: () => expenseClaimService.list(order.id),
    enabled: Boolean(options.withExpenses),
  });
  const { data: statusLog = [] } = useQuery({
    queryKey: ['order-status-log', order.id],
    queryFn: () => ordersService.getStatusLog(order.id),
  });
  const { data: statusRequests = [] } = useQuery<OrderStatusRequestEntry[]>({
    queryKey: ['order-status-requests', order.id],
    queryFn: () => ordersService.getStatusRequests(order.id),
    enabled: Boolean(options.withStatusRequests),
  });

  const orNow = (at: number) => at || Number.MAX_SAFE_INTEGER;

  // With no price yet, "দাম ঠিক করুন" is the next thing to do, so it waits at the bottom of the chat — under the
  // arrival, not above it (owner, 2026-12-10). Once a price exists, the card sits at the moment it was sent.
  const quote = quotes.length > 0 ? latest(...quotes.flatMap((item) => [item.createdAt, item.respondedAt])) : 0;
  const timing = latest(
    order.acceptedAt,
    order.timing?.arrivedAt,
    order.timing?.arrivalDisputedAt,
    ...extensions.flatMap((extension) => [extension.createdAt, extension.respondedAt]),
  );
  const running = openRevision(order);
  const rejectedRequests = options.withStatusRequests ? statusRequests.filter((request) => request.state === 'REJECTED') : [];

  return {
    quote: orNow(quote),
    timing: orNow(timing),
    // A schedule change (asked or answered) is the latest news about the visit: it comes back to the bottom.
    schedule: orNow(latest(...scheduleChanges.flatMap((change) => [change.createdAt, change.decidedAt]))),
    rating: orNow(latest(order.customerRating?.createdAt ?? order.completedAt)),
    revision: orNow(latest(running?.updatedAt, running?.createdAt)),
    expenses: orNow(expenseClaims.length > 0 ? latest(...expenseClaims.flatMap((claim) => [claim.createdAt, claim.reviewedAt])) : latest(order.completedAt)),
    statusHistory: orNow(latest(...statusLog.map((entry) => entry.createdAt), ...rejectedRequests.map((request) => request.decidedAt ?? request.createdAt))),
  };
}

/**
 * While older messages are still on the server, leaves out what happened before the oldest loaded message: it comes
 * back in its place as the reader scrolls up, so the history reads in order (the order card is at the very top).
 */
export function onlyLoaded(items: TimedCard[], messages: { createdAt: string }[], hasOlder: boolean): TimedCard[] {
  if (!hasOlder || messages.length === 0) return items;
  const from = new Date(messages[0].createdAt).getTime();
  return items.filter((item) => item.at >= from);
}

/** Timeline items and cards in one list, oldest first; on the same moment the timeline item comes first. */
export function mergeByTime(items: TimedCard[], cards: TimedCard[]): TimedCard[] {
  return [...items, ...cards].sort((first, second) => first.at - second.at);
}
