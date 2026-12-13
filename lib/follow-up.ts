import { Order, OrderStatus } from '@/types/order.types';

/*
 * A held order's follow-up with the client (followUpAt; owner, 2026-12-08): staff's Unassigned order (no partner),
 * or a running order its partner (or staff) put on hold, with the day and slot to talk to the client. It only shows
 * from the start of its own day (Dhaka), never days before, so the counselor and the partner see just the follow-ups
 * due today; an overdue one stays visible until it is moved, resumed or sent on. A running hold's follow-up is due
 * within its slot (2 hours); after that it is missed (the partner's ranking loses a little; the counselor takes it).
 * The client never gets followUpAt.
 */

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const dhakaDay = (time: number) => new Date(time + DHAKA_OFFSET_MS).toISOString().slice(0, 10);

/** Staff's Unassigned order on hold: pending, held, with nobody asked (an unserved one is apart, see below). */
export const isUnassignedHold = (order: Order) =>
  order.orderStatus === OrderStatus.PENDING && Boolean(order.isOnHold) && !order.legalEscalatedAt && !order.unservedAt;

/**
 * Placed where no partner serves the area (owner, 2026-12-08): pending, held, offered to nobody, chat closed. Every
 * role sees it as Unserved (the client can sort it out in Support) until staff assign a partner.
 */
export const isUnservedHold = (order: Order) => order.orderStatus === OrderStatus.PENDING && Boolean(order.isOnHold) && Boolean(order.unservedAt);

/** A running order (accepted / in progress) on hold: its follow-up is the partner's or staff's. */
export const isRunningHold = (order: Order) =>
  (order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS) && Boolean(order.isOnHold);

/** A held order that has a follow-up time: staff's Unassigned one, or a running hold. */
export const hasFollowUp = (order: Order) => Boolean(order.followUpAt) && (isUnassignedHold(order) || isRunningHold(order));

/** A running hold's follow-up is on time within its slot (backend FOLLOW_UP_WINDOW_MS). */
const FOLLOW_UP_WINDOW_MS = 2 * 60 * 60 * 1000;

/** isMissed: a running hold's follow-up whose slot is over (it counts against the partner). */
export type FollowUpState = { ms: number; isOverdue: boolean; isMissed: boolean; at: number };

/** The follow-up to show now: on its day (counting down) or after it (overdue). Null before its day or without one. */
export function followUpState(order: Order, now = Date.now()): FollowUpState | null {
  if (!hasFollowUp(order)) return null;
  const at = new Date(order.followUpAt!).getTime();
  if (!Number.isFinite(at)) return null;
  if (at <= now) return { ms: now - at, isOverdue: true, isMissed: isRunningHold(order) && now > at + FOLLOW_UP_WINDOW_MS, at };
  return dhakaDay(at) === dhakaDay(now) ? { ms: at - now, isOverdue: false, isMissed: false, at } : null;
}

/** "10 ডিসেম্বর, 10:00 AM": the follow-up's day and time in Dhaka. */
export const formatFollowUpAt = (iso: string) =>
  new Date(iso).toLocaleString('bn-BD-u-nu-latn', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true });
