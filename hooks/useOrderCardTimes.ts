import { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ordersService } from '@/services/orders.service';
import { expenseClaimService } from '@/services/expense-claim.service';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { useOrderTiming } from '@/hooks/useOrderTiming';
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
  /*
   * An action writes its chat bubble (the status update "They have arrived, work started") and updates its cards in the same
   * second. The bubble is the news, the cards are what follows from it, so each card is nudged a moment past the
   * event: the bubble stays above, the cards under it (owner, 2026-12-10).
   */
  const after = (at: number, steps = 1) => (at > 0 ? at + steps * 1000 : 0);

  // A price exists: the card sits at the moment it was sent. None yet: pricing opens when the partner arrives, so
  // the card sits at that moment — right under the arrival, never above it (owner, 2026-12-10). Before the arrival
  // there is nothing to price and the card is not shown at all (QuoteCard).
  // Two steps past the arrival, so it reads: "They have arrived, work started" → schedule → price.
  /*
   * An order with no visit (a digital one) has no arrival at all: pricing opens the moment a partner accepts it,
   * so the card sits at that moment and stays there. Without this it had no time of its own and was pushed to the
   * bottom again by every new message (owner, 2026-12-12).
   */
  const pricingOpenedAt = order.timing ? latest(order.timing.arrivedAt) : latest(order.acceptedAt, order.createdAt);
  const quote = quotes.length > 0 ? latest(...quotes.flatMap((item) => [item.createdAt, item.respondedAt])) : after(pricingOpenedAt, 2);
  const timing = after(
    latest(
      order.acceptedAt,
      order.timing?.arrivedAt,
      order.timing?.arrivalDisputedAt,
      ...extensions.flatMap((extension) => [extension.createdAt, extension.respondedAt]),
    ),
  );
  const running = openRevision(order);
  const rejectedRequests = options.withStatusRequests ? statusRequests.filter((request) => request.state === 'REJECTED') : [];

  return {
    quote: orNow(quote),
    timing: orNow(timing),
    rating: orNow(latest(order.clientRating?.createdAt ?? order.completedAt)),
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
