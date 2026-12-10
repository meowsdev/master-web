'use client';

import { useMemo } from 'react';
import { useMyOrders } from './useMyOrders';
import { Order, OrderStatus, PaymentStatus } from '@/types/order.types';

/** An order still owes money: it has a price, it was not cancelled, and something of it is unpaid. */
const isUnpaid = (order: Order) =>
  !order.isPricePending &&
  order.orderStatus !== OrderStatus.CANCELLED &&
  order.paymentStatus !== PaymentStatus.PAID &&
  order.paymentStatus !== PaymentStatus.REFUNDED &&
  Number(order.dueAmount) > 0;

/**
 * What the signed-in customer owes, the way a provider sees their own due (owner, 2026-12-10): it appears the
 * moment a package order is placed or the provider's price is accepted, and it is gone once the order is paid —
 * online here, or in cash to whoever did the work.
 * Built from the orders the customer already loads, so nothing extra is fetched.
 */
export function useCustomerDue(userId: string | undefined) {
  const { data: orders, isLoading } = useMyOrders(userId);
  return useMemo(() => {
    const unpaid = (orders ?? []).filter(isUnpaid);
    return {
      orders: unpaid,
      dueAmount: unpaid.reduce((sum, order) => sum + Number(order.dueAmount), 0),
      isLoaded: !isLoading && orders !== undefined,
    };
  }, [orders, isLoading]);
}
