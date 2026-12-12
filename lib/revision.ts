import { Order, OrderStatus, ServiceRevision } from '@/types/order.types';

/*
 * The 7-day service warranty, as the screens show it. The backend decides (service-revision/revision-window.ts);
 * these helpers only choose what to show.
 */

export const REVISION_WINDOW_DAYS = 7;

/** The revision the provider is still working on, if any. */
export const openRevision = (order: Order): ServiceRevision | undefined =>
  order.revisions?.find((revision) => revision.revisionStatus === 'REQUESTED' || revision.revisionStatus === 'ACCEPTED');

/**
 * Digital work is handed over as a link before it is paid for, so the customer may send it back **before**
 * accepting it too (owner, 2026-12-12): the order is still running, a link has arrived and the bill has not been
 * settled. After accepting it, the same 7-day warranty as every other order applies.
 */
export const canAskRevisionBeforeAccepting = (order: Order, hasDelivery: boolean) =>
  order.serviceKind === 'DIGITAL' &&
  hasDelivery &&
  order.orderStatus === OrderStatus.IN_PROGRESS &&
  !order.completedAt &&
  !openRevision(order);

/** Whole days left to ask for a revision (rounded up), or null when the window is closed or never opened. */
export function revisionDaysLeft(order: Order, now = Date.now()): number | null {
  if (order.orderStatus !== OrderStatus.COMPLETED || !order.revisionDeadline || openRevision(order)) return null;
  const msLeft = new Date(order.revisionDeadline).getTime() - now;
  return msLeft > 0 ? Math.ceil(msLeft / (24 * 60 * 60 * 1000)) : null;
}
