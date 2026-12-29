import { Order, OrderStatus, PaymentStatus } from '@/types/order.types';
import { hasOpenRevision } from './partner/partner-order-filters';
import { followUpState, isUnassignedHold, isUnservedHold } from '@/lib/follow-up';
import { isDeliveredAwaitingAccept, isNegotiating } from '@/lib/digital-order';
import { ORDER_STATUS_LABEL } from './order-history/order-status';

/*
 * The order list's filter chips: the same for every role (client, partner, specialist, admin and other staff),
 * each with its count. "All" is added by the shared sidebar top. Every order falls in exactly one status chip, so
 * their counts add up to All; the time chips after them are extra views.
 */
export const ORDER_STATUS_CHIPS = ['Pending', 'Active', 'Revision', 'Complete', 'Cancel', 'Hold'] as const;

/*
 * After the status chips, three views of the running orders by time. Unlike the status chips these overlap (a late
 * order is also Active): Today and Upcoming by the booked day, Late by the arrival / work deadline.
 */
export const ORDER_TIME_CHIPS = ['Today', 'Upcoming', 'Late'] as const;

export const ORDER_LIST_CHIPS = [...ORDER_STATUS_CHIPS, ...ORDER_TIME_CHIPS] as const;

/*
 * Staff's lists add Unassigned after Hold (owner, 2026-12-08): their Unassigned orders on hold (no partner, waiting
 * for a follow-up with the client) move there out of Hold, so the status counts still add up to All. A cancelled
 * Unassigned order is in Cancel like any other. The client still sees theirs under Hold.
 */
export const UNASSIGNED_CHIP = 'Unassigned';

/** Orders placed where no partner serves the area: their own chip after Hold, for every role that has them. */
export const UNSERVED_CHIP = 'Unserved';

/**
 * Not a chip: the "N follow-ups today" banner's view (owner, 2026-12-08), every held order whose follow-up is due today or
 * overdue (Unassigned and running holds), the soonest first.
 */
export const FOLLOW_UP_TODAY_FILTER = "Today's follow-ups";

/**
 * The status word a held order shows instead of its Pending / running status: Unserved, Unassigned (staff's order
 * with no partner yet: it reads Unassigned everywhere, never Hold — owner, 2026-12-10), or Hold. Null otherwise.
 */
export const heldStatusLabel = (order: Order): { text: string; className: string } | null =>
  isUnservedHold(order)
    ? { text: 'Unserved', className: 'text-[#b7791f]' }
    : isUnassignedHold(order)
      ? { text: 'Unassigned', className: 'text-[#b7791f]' }
      : isHeld(order)
        ? { text: 'Hold', className: 'text-[#b7791f]' }
        : null;
/**
 * The one word an order's status reads as, wherever it is shown: the list row, the partner's info card and the
 * details panel. Held first (Unserved / Unassigned / Hold), then a digital custom request still being
 * negotiated, then digital work handed over and waiting to be accepted, then the order's own status.
 */
export const orderStatusBadge = (order: Order): { text: string; className: string } =>
  heldStatusLabel(order) ??
  (isNegotiating(order)
    ? { text: 'Negotiating', className: 'text-[#b7791f]' }
    : isDeliveredAwaitingAccept(order)
      ? { text: 'Delivered', className: 'text-brand-blue' }
      : ORDER_STATUS_LABEL[effectiveOrderStatus(order)]);

/*
 * Staff see Unassigned first, right after All (owner, 2026-12-10): those orders are the ones waiting for the office
 * to act, and at the end of the row they sat off-screen behind the chip row's arrows.
 */
export const STAFF_ORDER_LIST_CHIPS = [UNASSIGNED_CHIP, ...ORDER_STATUS_CHIPS, ...ORDER_TIME_CHIPS] as const;
/** The client's chips: the shared ones plus Unserved after Hold. */
export const CLIENT_ORDER_LIST_CHIPS = [...ORDER_STATUS_CHIPS, UNSERVED_CHIP, ...ORDER_TIME_CHIPS] as const;

/** Today's calendar date in Dhaka, as YYYY-MM-DD. */
const dhakaToday = () => new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);

const isRunning = (order: Order) => ACTIVE_STATUSES.includes(order.orderStatus);

/**
 * Past its arrival or work deadline right now (worked out again from the deadlines, so the list does not wait for a
 * refetch). Never for a held, finished or untimed order.
 */
export function isOrderLate(order: Order, now = Date.now()): boolean {
  const timing = order.timing;
  if (!timing || timing.phase === 'DONE' || !isRunning(order) || order.isOnHold) return false;
  if (!timing.arrivedAt) return now > new Date(timing.arriveBy).getTime();
  return timing.finishBy !== null && now > new Date(timing.finishBy).getTime();
}

/** The booked visit day (YYYY-MM-DD), or null. */
const visitDay = (order: Order) => order.bookingDetail?.scheduledDate?.slice(0, 10) ?? null;

/** When anyone last did something in the order: the backend's time, or a message just sent / received here. */
const lastActivityTime = (order: Order, bumps: Record<string, string>) => {
  const times = [new Date(order.lastActivityAt ?? order.createdAt).getTime(), bumps[order.id] ? new Date(bumps[order.id]).getTime() : 0];
  return Math.max(...times.map((time) => (Number.isFinite(time) ? time : 0)));
};

/**
 * The list's order: by the booked visit (soonest first) on Today and Upcoming, so the day reads like a schedule;
 * everywhere else the order with the latest action on top (a message, a status change, a request... by anyone), like
 * WhatsApp. `bumps`: messages sent or received here since the last refetch (useOrderActivityStore).
 */
export function compareOrdersForChip(chip: string, bumps: Record<string, string> = {}) {
  // Unassigned reads like a call list: the soonest follow-up first, any without one last.
  if (chip === UNASSIGNED_CHIP || chip === FOLLOW_UP_TODAY_FILTER) {
    return (a: Order, b: Order) => (a.followUpAt ?? '9999').localeCompare(b.followUpAt ?? '9999');
  }
  if (chip === 'Today' || chip === 'Upcoming') {
    return (a: Order, b: Order) => (a.timing?.slotStart ?? visitDay(a) ?? '').localeCompare(b.timing?.slotStart ?? visitDay(b) ?? '');
  }
  return (a: Order, b: Order) => lastActivityTime(b, bumps) - lastActivityTime(a, bumps) || b.createdAt.localeCompare(a.createdAt);
}

/** Active: a partner has the order (ACCEPTED is how old orders said it). */
const ACTIVE_STATUSES: OrderStatus[] = [OrderStatus.ACCEPTED, OrderStatus.IN_PROGRESS];
const ACTIVE = ACTIVE_STATUSES;

/**
 * Complete means the money is settled (owner, 2026-12-13).
 *
 * An order can carry the Complete status while the client still owes for it: an admin's status box moves the
 * status without taking any payment. Until that money is paid the order is not finished, so it keeps showing as
 * Active for everyone — the client, the counselor, the office and the partner alike, so no two people see a
 * different answer. The backend now refuses to complete an order with money due, so this covers the ones already
 * in that state.
 */
export const isAwaitingPayment = (order: Order) => order.orderStatus === OrderStatus.COMPLETED && hasMoneyDue(order);

/*
 * Money is still owed on this order. What is owed is `dueAmount`, and nothing else (owner, 2026-12-29).
 *
 * It used to ask paymentStatus as well, and a bill that grew after it was settled -- a revision priced at ৳1000
 * more, an approved extra charge -- left the order saying PAID while owing again. The client was then shown no
 * due in their header and no Pay Now, with no way to pay what they had just accepted. The server marks such an
 * order PARTIAL again now, and reading the amount keeps the orders already in that state payable.
 *
 * A refunded order owes nothing, and a cancelled one is not collected here (its money is settled by the cancel
 * rules); an order with no price yet has no bill to owe.
 */
export const hasMoneyDue = (order: Order) =>
  !order.isPricePending &&
  order.orderStatus !== OrderStatus.CANCELLED &&
  order.paymentStatus !== PaymentStatus.REFUNDED &&
  Number(order.dueAmount ?? 0) > 0;

/**
 * The status an order reads as, everywhere its status is shown (owner, 2026-12-13).
 *
 * Complete with money still owed is not finished, so it reads Active — the same word for the client, the
 * partner, the specialist, the counselor and the office, on the list row, the status chip and the details
 * panel. Every other order reads its own status.
 */
export const effectiveOrderStatus = (order: Order): OrderStatus =>
  isAwaitingPayment(order) ? OrderStatus.IN_PROGRESS : order.orderStatus;

/**
 * Paused by its specialist, partner or an admin while it runs, or staff's Hold order (pending, no partner yet, offered
 * to nobody until staff send it to a partner).
 */
export const isOrderOnHold = (order: Order) =>
  Boolean(order.isOnHold) && (order.orderStatus === OrderStatus.PENDING || order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS);

/*
 * Hold: a running order held by its people or an admin (legal escalation holds it too, and Resume lifts it), a pending
 * order sent to legal escalation, or an old DISPUTED order.
 */
export const isHeld = (order: Order) =>
  isOrderOnHold(order) || order.orderStatus === OrderStatus.DISPUTED || (Boolean(order.legalEscalatedAt) && order.orderStatus === OrderStatus.PENDING);
const isInRevision = (order: Order) => !isHeld(order) && hasOpenRevision(order);

export function matchesOrderListFilter(order: Order, chip: string, isStaffList = false): boolean {
  switch (chip) {
    case 'All': return true;
    case 'Pending': return order.orderStatus === OrderStatus.PENDING && !isHeld(order);
    case 'Active': return (ACTIVE.includes(order.orderStatus) || isAwaitingPayment(order)) && !isHeld(order) && !isInRevision(order);
    case 'Revision': return isInRevision(order);
    case 'Complete': return order.orderStatus === OrderStatus.COMPLETED && !isInRevision(order) && !isAwaitingPayment(order);
    case 'Cancel': return order.orderStatus === OrderStatus.CANCELLED;
    case 'Hold': return isHeld(order) && !isUnservedHold(order) && !(isStaffList && isUnassignedHold(order));
    case UNSERVED_CHIP: return isUnservedHold(order);
    case UNASSIGNED_CHIP: return isStaffList && isUnassignedHold(order);
    case FOLLOW_UP_TODAY_FILTER: return followUpState(order) !== null;
    case 'Today': return isRunning(order) && visitDay(order) === dhakaToday();
    case 'Upcoming': return isRunning(order) && (visitDay(order) ?? '') > dhakaToday();
    case 'Late': return isOrderLate(order);
    default: return false;
  }
}

/** How many orders each chip (All included) would show. */
export function countOrdersByChip(orders: Order[], isStaffList = false): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const chip of ['All', ...(isStaffList ? STAFF_ORDER_LIST_CHIPS : ORDER_LIST_CHIPS), UNSERVED_CHIP]) counts[chip] = orders.filter((order) => matchesOrderListFilter(order, chip, isStaffList)).length;
  return counts;
}
