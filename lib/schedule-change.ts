import { Order, OrderStatus } from '@/types/order.types';

/** The statuses whose visit time can still be moved (same rule as the backend). */
const CHANGEABLE: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.ACCEPTED, OrderStatus.IN_PROGRESS];

/**
 * Whether "শিডিউল চেঞ্জ" belongs in this order's + menu (owner, 2026-12-10): while the order is still running and
 * nobody has arrived yet. The backend checks the same thing again.
 */
export const canChangeSchedule = (order: Pick<Order, 'orderStatus' | 'bookingDetail' | 'timing'>) =>
  CHANGEABLE.includes(order.orderStatus) && !order.timing?.arrivedAt && Boolean(order.bookingDetail?.timeSlot);
