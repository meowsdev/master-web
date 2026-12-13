import { Order, OrderStatus } from '@/types/order.types';

/** The statuses whose visit time can still be moved (same rule as the backend). */
const CHANGEABLE: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.ACCEPTED, OrderStatus.IN_PROGRESS];

/**
 * Whether "Change schedule" belongs in this order's + menu (owner, 2026-12-10): while the order is still running and
 * nobody has arrived yet. The backend checks the same thing again.
 */
export const canChangeSchedule = (order: Pick<Order, 'orderStatus' | 'bookingDetail' | 'timing' | 'serviceKind'>) =>
  CHANGEABLE.includes(order.orderStatus) &&
  !order.timing?.arrivedAt &&
  Boolean(isDeadlineOrder(order) ? order.bookingDetail?.scheduledDate : order.bookingDetail?.timeSlot);

/**
 * A digital order has no visit hour: what moves is its delivery deadline, a day (owner, 2026-12-12). Everything
 * else works the same — the other side approves, staff decide at once, and nobody answering means yes (three days
 * here, three hours on a visit).
 */
export const isDeadlineOrder = (order: Pick<Order, 'serviceKind'>) => order.serviceKind === 'DIGITAL';

/** What the + menu's entry is called on this order. */
export const scheduleChangeLabel = (order: Pick<Order, 'serviceKind'>) => (isDeadlineOrder(order) ? 'Change deadline' : 'Change schedule');
