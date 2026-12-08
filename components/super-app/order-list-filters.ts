import { Order, OrderStatus } from '@/types/order.types';
import { hasOpenRevision } from './provider/provider-order-filters';

/*
 * The order list's filter chips: the same for every role (customer, provider, technician, admin and other staff),
 * each with its count. "All" is added by the shared sidebar top. Every order falls in exactly one status chip, so
 * their counts add up to All; the time chips after them are extra views.
 */
export const ORDER_STATUS_CHIPS = ['Pending', 'Active', 'Revision', 'Complete', 'Cancel', 'Hold'] as const;

/*
 * After the status chips, three views of the running orders by time. Unlike the status chips these overlap (a late
 * order is also Active): Today and Upcoming by the booked day, Late by the arrival / work deadline.
 */
export const ORDER_TIME_CHIPS = ['আজ', 'সামনে', 'লেট'] as const;

export const ORDER_LIST_CHIPS = [...ORDER_STATUS_CHIPS, ...ORDER_TIME_CHIPS] as const;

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
  if (chip === 'আজ' || chip === 'সামনে') {
    return (a: Order, b: Order) => (a.timing?.slotStart ?? visitDay(a) ?? '').localeCompare(b.timing?.slotStart ?? visitDay(b) ?? '');
  }
  return (a: Order, b: Order) => lastActivityTime(b, bumps) - lastActivityTime(a, bumps) || b.createdAt.localeCompare(a.createdAt);
}

/** Active: a provider has the order (ACCEPTED is how old orders said it). */
const ACTIVE_STATUSES: OrderStatus[] = [OrderStatus.ACCEPTED, OrderStatus.IN_PROGRESS];
const ACTIVE = ACTIVE_STATUSES;

/**
 * Paused by its technician, provider or an admin while it runs, or staff's Hold order (pending, no provider yet, offered
 * to nobody until staff send it to a provider).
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

export function matchesOrderListFilter(order: Order, chip: string): boolean {
  switch (chip) {
    case 'All': return true;
    case 'Pending': return order.orderStatus === OrderStatus.PENDING && !isHeld(order);
    case 'Active': return ACTIVE.includes(order.orderStatus) && !isHeld(order) && !isInRevision(order);
    case 'Revision': return isInRevision(order);
    case 'Complete': return order.orderStatus === OrderStatus.COMPLETED && !isInRevision(order);
    case 'Cancel': return order.orderStatus === OrderStatus.CANCELLED;
    case 'Hold': return isHeld(order);
    case 'আজ': return isRunning(order) && visitDay(order) === dhakaToday();
    case 'সামনে': return isRunning(order) && (visitDay(order) ?? '') > dhakaToday();
    case 'লেট': return isOrderLate(order);
    default: return false;
  }
}

/** How many orders each chip (All included) would show. */
export function countOrdersByChip(orders: Order[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const chip of ['All', ...ORDER_LIST_CHIPS]) counts[chip] = orders.filter((order) => matchesOrderListFilter(order, chip)).length;
  return counts;
}
