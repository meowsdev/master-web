'use client';

import { useMyOrders } from '@/hooks/useMyOrders';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { Order } from '@/types/order.types';
import { User } from '@/types/auth.types';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { buildOrderTabLabel } from '../order-chat/order-labels';
import { OrderHistoryListItem } from './OrderHistoryListItem';
import { CLIENT_ORDER_LIST_CHIPS } from '../order-list-filters';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { useOrderListFiltering } from '@/hooks/useOrderListFiltering';
import { useT } from '@/lib/i18n';

interface ClientOrdersSidebarProps {
  user: User;
  onStartNewOrder: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  /** Phones show the list and the chat one at a time. */
  onOrderOpened: () => void;
}

/*
 * The Orders view of the sidebar: the same profile header, + button, search and chips as the
 * services list, but the rows are the client's own orders, newest first, filtered by status.
 */
export function ClientOrdersSidebar({ user, onStartNewOrder, onOpenAuth, onOpenProfile, onOrderOpened }: ClientOrdersSidebarProps) {
  const t = useT();
  const { data: orders = [], isLoading } = useMyOrders(user.id);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const { searchQuery, setSearchQuery, activeFilterChip, setActiveFilterChip, chipCounts, visibleOrders } = useOrderListFiltering({
    orders,
    searchTextOf: (order) => `${buildOrderTabLabel(order)} ${order.service?.name ?? ''} ${order.service?.category?.name ?? ''}`,
  });

  const handleSelect = (order: Order) => {
    selectOrder(user.id, order.id);
    onOrderOpened();
  };

  return (
    <>
      <ClientSidebarTop
        isAuthenticated
        user={user}
        onStartNewOrder={onStartNewOrder}
        onOpenAuth={onOpenAuth}
        onOpenAccount={onOpenProfile}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip={activeFilterChip}
        onSelectFilterChip={setActiveFilterChip}
        categoryNames={[...CLIENT_ORDER_LIST_CHIPS]}
        chipCounts={chipCounts}
        isSearchCollapsed={false}
        searchPlaceholder="Search orders..."
      />

      <SidebarScroll>
        {isLoading && <SidebarLoading>{t('Loading orders...')}</SidebarLoading>}
        {!isLoading && visibleOrders.length === 0 && (
          <SidebarEmpty>
            {orders.length === 0 ? t('You have not placed any order yet.') : t('No orders match.')}
          </SidebarEmpty>
        )}
        {visibleOrders.map((order) => (
          <OrderHistoryListItem key={order.id} order={order} isSelected={order.id === openOrderId} onSelect={handleSelect} isClientList />
        ))}
      </SidebarScroll>
    </>
  );
}
