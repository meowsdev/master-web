import { Order, OrderStatus } from '@/types/order.types';

/*
 * How a digital order moves, the way Fiverr works (owner, 2026-12-12):
 *
 *   Pending → Active (price agreed, the deadline clock runs) → Delivered (the link is with the client)
 *           → Complete (the client accepts and pays)
 *   Delivered → Revision → Delivered again; Complete → Revision inside the 7-day warranty → Complete.
 *
 * There is no Hold once the price is fixed, and Cancel stays open until the order is complete. The backend says
 * the same (order-transitions.ts `holdProblem`, service-revision, order-delivery).
 */

export const isDigital = (order: Pick<Order, 'serviceKind'>) => order.serviceKind === 'DIGITAL';

/**
 * Negotiating (owner, 2026-12-29): a digital custom request a partner has taken, with no price agreed yet.
 *
 * Nothing has been promised at this point -- not what the work is, not what it costs, not when it lands -- so
 * the order must not read as work in progress and its delivery clock must not run (lib/order-countdown.ts).
 * The partner and the client talk it over in the chat; the partner sends an offer; the client's button on it
 * is "Accept & Pay", so accepting and paying are one action (the backend refuses a plain Accept on a digital
 * order). The moment that money is in, the order is Active and the countdown to the deadline starts -- there
 * is no state in between.
 *
 * A package is never here: it is paid for and priced before it exists.
 */
export const isNegotiating = (order: Pick<Order, 'serviceKind' | 'isPricePending' | 'orderStatus'>) =>
  isDigital(order) &&
  Boolean(order.isPricePending) &&
  (order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS);

/**
 * Whether the order can be paused at all. Digital work whose price is agreed cannot: the delivery deadline is
 * running, so it is finished or cancelled. Home & Field orders hold exactly as they always have.
 */
export const canHoldOrder = (order: Pick<Order, 'serviceKind' | 'isPricePending'>) => !(isDigital(order) && !order.isPricePending);

/** Delivered: the work is with the client and the order waits for them to accept it (pay). */
export const isDeliveredAwaitingAccept = (order: Order) =>
  isDigital(order) &&
  order.orderStatus === OrderStatus.IN_PROGRESS &&
  !order.completedAt &&
  order.paymentMode === 'ONLINE' &&
  order.confirmationStatus === 'PENDING';
