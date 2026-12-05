import { Order, OrderStatus, PendingOrderStatusRequest } from '@/types/order.types';

/**
 * A cash Work Complete waiting for an admin (or the hour's auto-approval): the order still runs, but the work is
 * done. Null when there is none.
 */
export function waitingCompletion(order: Order): PendingOrderStatusRequest | null {
  const request = order.statusRequests?.[0];
  return request && request.toStatus === OrderStatus.COMPLETED ? request : null;
}
