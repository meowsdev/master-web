import { Order, OrderStatus } from '@/types/order.types';

/*
 * How a digital order moves, the way Fiverr works (owner, 2026-12-12):
 *
 *   Pending → Active (price agreed, the deadline clock runs) → Delivered (the link is with the customer)
 *           → Complete (the customer accepts and pays)
 *   Delivered → Revision → Delivered again; Complete → Revision inside the 7-day warranty → Complete.
 *
 * There is no Hold once the price is fixed, and Cancel stays open until the order is complete. The backend says
 * the same (order-transitions.ts `holdProblem`, service-revision, order-delivery).
 */

export const isDigital = (order: Pick<Order, 'serviceKind'>) => order.serviceKind === 'DIGITAL';

/**
 * Whether the order can be paused at all. Digital work whose price is agreed cannot: the delivery deadline is
 * running, so it is finished or cancelled. Home & Field orders hold exactly as they always have.
 */
export const canHoldOrder = (order: Pick<Order, 'serviceKind' | 'isPricePending'>) => !(isDigital(order) && !order.isPricePending);

/** Delivered: the work is with the customer and the order waits for them to accept it (pay). */
export const isDeliveredAwaitingAccept = (order: Order) =>
  isDigital(order) &&
  order.orderStatus === OrderStatus.IN_PROGRESS &&
  !order.completedAt &&
  order.paymentAndTip?.paymentMode === 'ONLINE' &&
  order.paymentAndTip.confirmationStatus === 'PENDING';
