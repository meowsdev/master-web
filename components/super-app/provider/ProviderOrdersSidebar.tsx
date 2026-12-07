'use client';

import { useMemo, useState } from 'react';
import { useRequestedOrderChip } from '@/store/useOrderListChipRequest';
import { Order } from '@/types/order.types';
import { User } from '@/types/auth.types';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { AdminCreateOrderPanel } from '../admin/panels/AdminCreateOrderPanel';
import { ProviderKycBanner } from '../kyc/ProviderKycBanner';
import { CustomerSidebarTop } from '../CustomerSidebarTop';
import { OrderHistoryListItem } from '../order-history/OrderHistoryListItem';
import { SupportChatRow } from '../support/SupportChatRow';
import { CustomerAvatar } from './CustomerAvatar';
import { ProviderProfileHeader } from './ProviderProfileHeader';
import { hasOpenRevision, providerOrderTitle } from './provider-order-filters';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { ORDER_LIST_CHIPS, compareOrdersForChip, countOrdersByChip, matchesOrderListFilter } from '../order-list-filters';

interface ProviderOrdersSidebarProps {
  user: User;
  orders: Order[];
  isLoading: boolean;
  activeOrderId: string | null;
  onSelectOrder: (order: Order) => void;
  onOpenAuth: () => void;
  /** Opens the pinned Support chat. */
  onOpenSupport: () => void;
  isSupportOpen: boolean;
}

/*
 * The provider's landing list: their profile with the due and Pay Now, search, status chips and
 * one row per order (id and customer). Same top section and rows as the customer's list.
 */
export function ProviderOrdersSidebar({ user, orders, isLoading, activeOrderId, onSelectOrder, onOpenAuth, onOpenSupport, isSupportOpen }: ProviderOrdersSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterChip, setActiveFilterChip] = useState('All');
  // Support's call question ("about my order? yes") opens this list on the running orders.
  useRequestedOrderChip(setActiveFilterChip);
  const chipCounts = useMemo(() => countOrdersByChip(orders), [orders]);
  const panelKind = useOrderPanelStore((state) => state.kind);
  const closePanel = useOrderPanelStore((state) => state.close);

  // A message sent or received here moves its order to the top at once (the list's refetch brings the rest).
  const activityBumps = useOrderActivityStore((state) => state.bumps);
  const visibleOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return orders
      .filter((order) => matchesOrderListFilter(order, activeFilterChip))
      .filter((order) => {
        if (!query) return true;
        const customer = order.customer?.user;
        const haystack = `${order.referenceCode} ${customer?.name ?? ''} ${customer?.username ?? ''} ${order.service?.name ?? ''} ${order.service?.category?.name ?? ''}`;
        return haystack.toLowerCase().includes(query);
      })
      .sort(compareOrdersForChip(activeFilterChip, activityBumps));
  }, [orders, searchQuery, activeFilterChip, activityBumps]);

  return (
    <>
      <CustomerSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip={activeFilterChip}
        onSelectFilterChip={setActiveFilterChip}
        categoryNames={[...ORDER_LIST_CHIPS]}
        chipCounts={chipCounts}
        isSearchCollapsed={false}
        searchPlaceholder="Search orders..."
        profileSlot={<ProviderProfileHeader user={user} />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        {/* Until verified: where the KYC stands, with a button to it. */}
        <ProviderKycBanner userId={user.id} />
        <div className="pt-[8px]">
          <SupportChatRow userId={user.id} isActive={isSupportOpen} onOpen={onOpenSupport} />
        </div>
        {isLoading && <p className="p-[16px] text-center text-[14px] font-medium text-muted">Loading orders...</p>}
        {!isLoading && visibleOrders.length === 0 && (
          <p className="p-[24px] text-center text-[14px] font-medium text-muted">{orders.length === 0 ? 'No orders yet.' : 'No orders match.'}</p>
        )}
        {visibleOrders.map((order) => (
          <OrderHistoryListItem
            key={order.id}
            order={order}
            isSelected={order.id === activeOrderId}
            onSelect={onSelectOrder}
            title={providerOrderTitle(order)}
            avatar={<CustomerAvatar order={order} />}
            statusOverride={order.statusRequests?.length ? { text: 'অনুমোদনের অপেক্ষায়', className: 'text-[#b7791f]' } : hasOpenRevision(order) ? { text: 'Revision', className: 'text-[#b7791f]' } : undefined}
          />
        ))}
      </div>

      {/* The provider's New order form (opened by the + on the rail or in the header): a side panel on the right. */}
      {panelKind === 'providerOrder' && <AdminCreateOrderPanel key="order" adminId={user.id} booker="provider" onClose={closePanel} />}
      {/* The + button's Quotation: the same form, in its Quotation mode. */}
      {panelKind === 'quotation' && <AdminCreateOrderPanel key="quotation" adminId={user.id} booker="provider" initialKind="QUOTATION" onClose={closePanel} />}    </>
  );
}
