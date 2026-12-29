'use client';

import { useMemo, useState } from 'react';
import { Order } from '@/types/order.types';
import { useRequestedListChip } from '@/store/useListChipRequest';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { compareOrdersForChip, countOrdersByChip, matchesOrderListFilter } from '@/components/super-app/order-list-filters';

/*
 * What every order list in a sidebar does with its rows: hold the search box and the chosen status chip, count
 * the orders behind each chip, then keep the ones that match both and sort them. Three sidebars (client,
 * partner, specialist) each had their own copy of it.
 *
 * `searchTextOf` is the one thing they do not share: each list searches the fields that mean something on it,
 * so it says which text the search looks in.
 */
export function useOrderListFiltering({ orders, searchTextOf }: { orders: Order[]; searchTextOf: (order: Order) => string }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterChip, setActiveFilterChip] = useState('All');
  // Support's call question ("about my order? yes") opens this list on the running orders.
  useRequestedListChip('ORDERS', setActiveFilterChip);
  const chipCounts = useMemo(() => countOrdersByChip(orders), [orders]);

  // A message sent or received here moves its order to the top at once (the list's refetch brings the rest).
  const activityBumps = useOrderActivityStore((state) => state.bumps);
  const visibleOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return orders
      .filter((order) => matchesOrderListFilter(order, activeFilterChip))
      .filter((order) => !query || searchTextOf(order).toLowerCase().includes(query))
      .sort(compareOrdersForChip(activeFilterChip, activityBumps));
    // searchTextOf is written inline by the caller, so it is left out on purpose: it would be a new function
    // on every render and would recompute the list each time, which is what the memo is here to avoid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, searchQuery, activeFilterChip, activityBumps]);

  return { searchQuery, setSearchQuery, activeFilterChip, setActiveFilterChip, chipCounts, visibleOrders };
}
