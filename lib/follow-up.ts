import { Order, OrderStatus } from '@/types/order.types';

/*
 * An Unassigned order on hold (owner, 2026-12-08): staff keep it with no provider and talk to the customer at its
 * follow-up time (followUpAt). The follow-up only shows from the start of its own day (Dhaka), never days before, so a
 * counselor sees just the follow-ups due today; a missed one stays visible (overdue) until it is moved or sent on.
 */

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const dhakaDay = (time: number) => new Date(time + DHAKA_OFFSET_MS).toISOString().slice(0, 10);

/** Staff's Unassigned order on hold: pending, held, with nobody asked (an unserved one is apart, see below). */
export const isUnassignedHold = (order: Order) =>
  order.orderStatus === OrderStatus.PENDING && Boolean(order.isOnHold) && !order.legalEscalatedAt && !order.unservedAt;

/**
 * Placed where no provider serves the area (owner, 2026-12-08): pending, held, offered to nobody, chat closed. Every
 * role sees it as Unserved (the customer can sort it out in Support) until staff assign a provider.
 */
export const isUnservedHold = (order: Order) => order.orderStatus === OrderStatus.PENDING && Boolean(order.isOnHold) && Boolean(order.unservedAt);

export type FollowUpState = { ms: number; isOverdue: boolean; at: number };

/** The follow-up to show now: on its day (counting down) or after it (overdue). Null before its day or without one. */
export function followUpState(order: Order, now = Date.now()): FollowUpState | null {
  if (!isUnassignedHold(order) || !order.followUpAt) return null;
  const at = new Date(order.followUpAt).getTime();
  if (!Number.isFinite(at)) return null;
  if (at <= now) return { ms: now - at, isOverdue: true, at };
  return dhakaDay(at) === dhakaDay(now) ? { ms: at - now, isOverdue: false, at } : null;
}

/** "10 ডিসেম্বর, 10:00 AM": the follow-up's day and time in Dhaka. */
export const formatFollowUpAt = (iso: string) =>
  new Date(iso).toLocaleString('bn-BD-u-nu-latn', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true });
