'use client';

import { useMemo } from 'react';
import { useMyOrders } from './useMyOrders';
import { hasMoneyDue } from '@/components/super-app/order-list-filters';

/**
 * What the signed-in client owes, the way a partner sees their own due (owner, 2026-12-10): it appears the
 * moment a package order is placed or the partner's price is accepted, and it is gone once the order is paid —
 * online here, or in cash to whoever did the work.
 * Built from the orders the client already loads, so nothing extra is fetched.
 */
export function useClientDue(userId: string | undefined) {
  const { data: orders, isLoading } = useMyOrders(userId);
  return useMemo(() => {
    const unpaid = (orders ?? []).filter(hasMoneyDue);
    return {
      orders: unpaid,
      dueAmount: unpaid.reduce((sum, order) => sum + Number(order.dueAmount), 0),
      isLoaded: !isLoading && orders !== undefined,
    };
  }, [orders, isLoading]);
}
