'use client';

import { useMemo, useState } from 'react';
import { useRequestedOrderChip } from '@/store/useOrderListChipRequest';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { AdminCreateOrderPanel } from '../admin/panels/AdminCreateOrderPanel';
import { useSpecialistOrders } from '@/hooks/useSpecialistOrders';
import { useOrderHistoryStore, selectOpenOrderId } from '@/store/useOrderHistoryStore';
import { User } from '@/types/auth.types';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { OrderHistoryListItem } from '../order-history/OrderHistoryListItem';
import { ClientAvatar } from '../partner/ClientAvatar';
import { partnerOrderTitle } from '../partner/partner-order-filters';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { ORDER_LIST_CHIPS, compareOrdersForChip, countOrdersByChip, matchesOrderListFilter } from '../order-list-filters';
import { SupportChatRow } from '../support/SupportChatRow';
import { SpecialistProfileHeader } from './SpecialistProfileHeader';

interface SpecialistOrdersSidebarProps {
  user: User;
  onOrderOpened: () => void;
  onOpenAuth: () => void;
  /** Opens the pinned Support chat. */
  onOpenSupport: () => void;
  isSupportOpen: boolean;
}

/*
 * The specialist's landing list: only the orders their partner put them on. There is no service catalog, no
 * other clients and no other partners here; the backend sends nothing else, and this list shows nothing else.
 */
export function SpecialistOrdersSidebar({ user, onOrderOpened, onOpenAuth, onOpenSupport, isSupportOpen }: SpecialistOrdersSidebarProps) {
  const { data: orders = [], isLoading } = useSpecialistOrders(user.id);
  const chipCounts = useMemo(() => countOrdersByChip(orders), [orders]);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterChip, setActiveFilterChip] = useState('All');
  // Support's call question ("about my order? yes") opens this list on the running orders.
  useRequestedOrderChip(setActiveFilterChip);
  // + (here on a phone, in the rail on a computer): a Custom order for their partner, given to this specialist.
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
        const client = order.client?.user;
        return `${order.referenceCode} ${client?.name ?? ''} ${order.service?.name ?? ''}`.toLowerCase().includes(query);
      })
      .sort(compareOrdersForChip(activeFilterChip, activityBumps));
  }, [orders, searchQuery, activeFilterChip, activityBumps]);

  return (
    <>
      <ClientSidebarTop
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
        searchPlaceholder="Search my jobs..."
        profileSlot={<SpecialistProfileHeader user={user} />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        <div className="pt-[8px]">
          <SupportChatRow userId={user.id} isActive={isSupportOpen} onOpen={onOpenSupport} />
        </div>
        {isLoading && <p className="p-[16px] text-center text-[14px] font-medium text-muted">Loading your jobs...</p>}
        {!isLoading && visibleOrders.length === 0 && (
          <p className="p-[24px] text-center text-[14px] font-medium text-muted">{orders.length === 0 ? 'No jobs yet. Your partner will assign orders to you.' : 'No jobs match.'}</p>
        )}
        {visibleOrders.map((order) => (
          <OrderHistoryListItem
            key={order.id}
            order={order}
            isSelected={!isSupportOpen && order.id === openOrderId}
            onSelect={(selected) => {
              selectOrder(user.id, selected.id);
              onOrderOpened();
            }}
            title={partnerOrderTitle(order)}
            avatar={<ClientAvatar order={order} />}
<<<<<<< Updated upstream
            statusOverride={order.statusRequests?.length ? { text: 'অনুমোদনের অপেক্ষায়', className: 'text-[#b7791f]' } : undefined}
=======
            statusOverride={order.statusRequests?.length ? { text: 'Waiting for approval', className: 'text-[#b7791f]' } : undefined}
>>>>>>> Stashed changes
          />
        ))}
      </div>
      {panelKind === 'partnerOrder' && <AdminCreateOrderPanel key="specialist-order" adminId={user.id} booker="partner" isSpecialist onClose={closePanel} />}
      {/* The + button's Quotation: the same form in its Quotation mode; the order is the specialist's partner's. */}
      {panelKind === 'quotation' && <AdminCreateOrderPanel key="specialist-quotation" adminId={user.id} booker="partner" isSpecialist initialKind="QUOTATION" onClose={closePanel} />}
    </>
  );
}
