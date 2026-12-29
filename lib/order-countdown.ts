import { Order, OrderStatus } from '@/types/order.types';

/*
 * The live countdown of a taken order, worked out from its timing (the backend's deadlines):
 *   before the slot starts      → time left until the slot starts (when to go)
 *   slot started, not arrived   → time left until the arrival deadline
 *   past it, still not arrived  → how late (counting up)
 *   arrived ("I have arrived")          → time left of the work time
 *   past the work time          → how late (counting up)
 * Nothing for an order not taken yet, on hold (its clock is stopped), finished or cancelled, or without timing.
 */

export type CountdownKind = 'TO_SLOT' | 'TO_ARRIVE' | 'ARRIVAL_LATE' | 'TO_FINISH' | 'WORK_LATE' | 'TO_DEADLINE' | 'DELIVERY_LATE';

export interface OrderCountdown {
  kind: CountdownKind;
  /** What the time is for, in words. */
  label: string;
  /** Milliseconds left, or (when late) milliseconds over. */
  ms: number;
  isLate: boolean;
  /** Less than REMIND_BEFORE_MS before the slot starts: time to set off. */
  isSoon: boolean;
}

/** The "time to go" reminder comes this long before the slot starts. */
export const REMIND_BEFORE_MS = 2 * 60 * 60 * 1000;

const LABEL: Record<CountdownKind, string> = {
  TO_SLOT: 'Left before leaving for the job',
  TO_ARRIVE: 'Left to arrive',
  ARRIVAL_LATE: 'Late arriving',
  TO_FINISH: 'Left to finish the work',
  WORK_LATE: 'Late finishing',
  TO_DEADLINE: 'Left to deliver',
  DELIVERY_LATE: 'Late delivering',
};

/** A digital order's deadline turns amber inside its last day. */
const DEADLINE_SOON_MS = 24 * 60 * 60 * 1000;

/*
 * A digital order has no visit and no work hours: it has a delivery deadline, the day the client chose, and it
 * runs out at the end of that day, 11:59:59 PM Bangladesh time (owner, 2026-12-12). The clock starts the moment the
 * order is placed and keeps counting up once the day has passed, until the work is delivered.
 */
export function digitalDeadlineAt(order: Order): number | null {
  if (order.serviceKind !== 'DIGITAL') return null;
  const scheduledDate = order.bookingDetail?.scheduledDate;
  if (!scheduledDate) return null;
  const endOfDay = Date.parse(`${scheduledDate.slice(0, 10)}T23:59:59+06:00`);
  return Number.isNaN(endOfDay) ? null : endOfDay;
}

/*
 * A digital order counts down from the moment it is placed; it stops when it is finished, cancelled or on hold.
 *
 * A custom request being negotiated has no clock at all (owner, 2026-12-29): no price is agreed yet, so there
 * is nothing to be late for. It starts when the client accepts the partner's offer -- which is also when they
 * pay for it, since "Accept & Pay" is one action. A package is paid for before it exists, so it counts from
 * the moment it is placed, exactly as before.
 */
const isDigitalCounting = (order: Order) =>
  order.orderStatus !== OrderStatus.COMPLETED &&
  order.orderStatus !== OrderStatus.CANCELLED &&
  !order.isOnHold &&
  !order.isPricePending;

const isRunning = (order: Order) => order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;

/** Whether the order has a countdown at all (cheap: no clock needed). */
export const hasCountdown = (order: Order) =>
  digitalDeadlineAt(order) !== null
    ? isDigitalCounting(order)
    : Boolean(order.timing) && order.timing?.phase !== 'DONE' && isRunning(order) && !order.isOnHold;

export function orderCountdown(order: Order, now: number): OrderCountdown | null {
  const timing = order.timing;
  if (!hasCountdown(order)) return null;

  const make = (kind: CountdownKind, ms: number, isSoon = false): OrderCountdown => ({
    kind,
    label: LABEL[kind],
    ms: Math.max(0, ms),
    isLate: kind === 'ARRIVAL_LATE' || kind === 'WORK_LATE' || kind === 'DELIVERY_LATE',
    isSoon,
  });

  // A digital order: one clock, to the end of the deadline day, then counting up as late.
  const deadline = digitalDeadlineAt(order);
  if (deadline !== null) {
    return now < deadline ? make('TO_DEADLINE', deadline - now, deadline - now <= DEADLINE_SOON_MS) : make('DELIVERY_LATE', now - deadline);
  }
  if (!timing) return null;

  if (!timing.arrivedAt) {
    const slotStart = new Date(timing.slotStart).getTime();
    const arriveBy = new Date(timing.arriveBy).getTime();
    if (now < slotStart) return make('TO_SLOT', slotStart - now, slotStart - now <= REMIND_BEFORE_MS);
    if (now < arriveBy) return make('TO_ARRIVE', arriveBy - now, true);
    return make('ARRIVAL_LATE', now - arriveBy);
  }
  if (!timing.finishBy) return null;
  const finishBy = new Date(timing.finishBy).getTime();
  return now < finishBy ? make('TO_FINISH', finishBy - now) : make('WORK_LATE', now - finishBy);
}

/** "I have arrived" can be pressed from this long before the slot starts (backend EARLY_ARRIVAL_MIN). */
const EARLY_ARRIVAL_MS = 12 * 60 * 60 * 1000;

/** When "I have arrived" becomes pressable, as an ISO time. */
export const arrivalOpensAt = (slotStart: string) => new Date(new Date(slotStart).getTime() - EARLY_ARRIVAL_MS).toISOString();

/**
 * The partner must press "I have arrived" before sending a price: a timed order (it has timing) not arrived at yet.
 * Same rule as the backend (mustArriveBeforePricing); orders without timing are not held.
 */
export const mustArriveBeforePricing = (order: Order) => Boolean(order.timing) && !order.timing?.arrivedAt;

/** "I have arrived" is worth showing: a running, timed order not arrived at, not on hold. */
export const awaitsArrival = (order: Order) => Boolean(order.timing) && !order.timing?.arrivedAt && order.timing?.phase !== 'DONE' && isRunning(order) && !order.isOnHold;

const two = (value: number) => String(value).padStart(2, '0');

/** 93784000 → "1d 02:03:04"; 3723000 → "01:02:03". */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const clock = `${two(hours)}:${two(minutes)}:${two(seconds)}`;
  return days > 0 ? `${days}d ${clock}` : clock;
}
