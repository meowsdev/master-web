import { Order, OrderStatus, ServiceRevision } from '@/types/order.types';

/*
 * The 7-day service warranty, as the screens show it. The backend decides (service-revision/revision-window.ts);
 * these helpers only choose what to show.
 */

export const REVISION_WINDOW_DAYS = 7;

/** The revision the partner is still working on, if any. */
export const openRevision = (order: Order): ServiceRevision | undefined =>
  order.revisions?.find((revision) => revision.revisionStatus === 'REQUESTED' || revision.revisionStatus === 'ACCEPTED');

/**
 * Digital work is handed over as a link before it is paid for, so the client may send it back **before**
 * accepting it too (owner, 2026-12-12): the order is still running, a link has arrived and the bill has not been
 * settled. After accepting it, the same 7-day warranty as every other order applies.
 */
export const canAskRevisionBeforeAccepting = (order: Order, hasDelivery: boolean) =>
  order.serviceKind === 'DIGITAL' &&
  hasDelivery &&
  order.orderStatus === OrderStatus.IN_PROGRESS &&
  !order.completedAt &&
  !openRevision(order) &&
  freeRevisionsLeft(order) !== 0;

/** The free revisions a digital order comes with when the server says nothing (an older backend). */
export const DEFAULT_DIGITAL_REVISIONS = 3;

/**
 * The free revisions a digital order has left (owner, 2026-12-29): the number the option was sold with, less the
 * rounds already used. Null on a Home & Field order, which counts none: its 7-day warranty is the guarantee.
 * The server decides in the end (service-revision); this only chooses what the screens say.
 */
export function freeRevisionsLeft(order: Order): number | null {
  if (order.serviceKind !== 'DIGITAL' || order.revisionsUsed === undefined) return null;
  const allowed = order.revisionsAllowed ?? DEFAULT_DIGITAL_REVISIONS;
  return Math.max(0, allowed - order.revisionsUsed);
}

/** Whole days left to ask for a revision (rounded up), or null when the window is closed or never opened. */
export function revisionDaysLeft(order: Order, now = Date.now()): number | null {
  if (order.orderStatus !== OrderStatus.COMPLETED || !order.revisionDeadline || openRevision(order)) return null;
  const msLeft = new Date(order.revisionDeadline).getTime() - now;
  return msLeft > 0 ? Math.ceil(msLeft / (24 * 60 * 60 * 1000)) : null;
}
