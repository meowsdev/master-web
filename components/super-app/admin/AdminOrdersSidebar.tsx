'use client';

import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ordersService } from '@/services/orders.service';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderCounselors } from '@/hooks/useOrderCounselors';
import { UnderlineTabs } from '../UnderlineTabs';
import { newOrderMenu } from '@/lib/new-order-menu';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { User } from '@/types/auth.types';
import { Order } from '@/types/order.types';
import { CustomerSidebarTop } from '../CustomerSidebarTop';
import { OrderHistoryListItem } from '../order-history/OrderHistoryListItem';
import { CustomerAvatar } from '../provider/CustomerAvatar';
import { hasOpenRevision, providerOrderTitle } from '../provider/provider-order-filters';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { ORDER_LIST_CHIPS, compareOrdersForChip, countOrdersByChip, matchesOrderListFilter } from '../order-list-filters';
import { StaffSidebarHeader } from './AdminProfileHeader';
import { UnservedRequestsList } from './unserved/UnservedRequestsList';
import { useUnservedRequests } from './unserved/useUnservedRequests';

/** The chip after the status chips: orders nobody could take because no provider covers the area. */
const UNSERVED_CHIP = 'Unserved';

/** A counselor's view: their own orders (the default) or every order. */
type OrderScope = 'MINE' | 'ALL';

/** Every order on the platform, newest first. The backend returns all of them for an admin. */
export function useAdminOrders(userId: string | undefined) {
  return useQuery<Order[]>({
    queryKey: ['admin-orders', userId],
    queryFn: () => ordersService.getOrders(),
    enabled: Boolean(userId),
    refetchInterval: 5000,
  });
}

/*
 * The admin's landing list: the same search, status chips and rows as the provider's, but over every
 * order on the platform. The row names the order and the customer; the line under it names the provider.
 */
export function AdminOrdersSidebar({ user, onOrderOpened, onOpenAuth }: { user: User; onOrderOpened: () => void; onOpenAuth: () => void }) {
  const { data: allOrders = [], isLoading } = useAdminOrders(user.id);
  const { data: counselors = [] } = useOrderCounselors(user.id);
  const isCounselor = user.role === 'COUNSELOR';
  const [scope, setScope] = useState<OrderScope>('MINE');
  // A counselor starts on their own orders; the status chips and counts follow the chosen scope.
  const myOrders = useMemo(() => allOrders.filter((order) => order.counselorId === user.id), [allOrders, user.id]);
  const orders = isCounselor && scope === 'MINE' ? myOrders : allOrders;
  const scopeTabs: ReadonlyArray<{ id: OrderScope; label: string }> = [
    { id: 'MINE', label: `আমার অর্ডার (${myOrders.length})` },
    { id: 'ALL', label: `সব অর্ডার (${allOrders.length})` },
  ];
  const counselorName = useMemo(() => new Map(counselors.map((c) => [c.id, c.name ?? ''])), [counselors]);
  const counselorById = useMemo(() => new Map(counselors.map((c) => [c.id, { name: c.name || 'কাউন্সেলর', photo: c.profilePhoto }])), [counselors]);
  const { data: unserved = [], isLoading: isLoadingUnserved } = useUnservedRequests(user.id);
  const openUnservedCount = unserved.filter((request) => request.status === 'OPEN').length;
  const chipCounts = useMemo(() => ({ ...countOrdersByChip(orders), [UNSERVED_CHIP]: openUnservedCount }), [orders, openUnservedCount]);
  const panelKind = useOrderPanelStore((state) => state.kind);
  const panelTarget = useOrderPanelStore((state) => state.orderId);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const openPanel = useOrderPanelStore((state) => state.open);
  const { canCreateOrders, canIssueQuotations } = useStaffPermissions();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterChip, setActiveFilterChip] = useState('All');

  // A message sent or received here moves its order to the top at once (the list's refetch brings the rest).
  const activityBumps = useOrderActivityStore((state) => state.bumps);
  const visibleOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return orders
      .filter((order) => matchesOrderListFilter(order, activeFilterChip))
      .filter((order) => {
        if (!query) return true;
        const customer = order.customer?.user;
        // A pending order has no provider yet, only a stand-in, so it is not searchable by one.
        const provider = order.isAccepted ? order.provider?.user : undefined;
        const haystack = `${order.referenceCode} ${customer?.name ?? ''} ${customer?.username ?? ''} ${provider?.name ?? ''} ${provider?.username ?? ''} ${order.isAccepted ? order.provider?.companyName ?? '' : ''} ${order.service?.name ?? ''} ${order.counselorId ? counselorName.get(order.counselorId) ?? '' : ''}`;
        return haystack.toLowerCase().includes(query);
      })
      .sort(compareOrdersForChip(activeFilterChip, activityBumps));
  }, [orders, searchQuery, activeFilterChip, activityBumps, counselorName]);

  const visibleUnserved = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return unserved;
    return unserved.filter((request) => `${request.serviceName} ${request.customer.name ?? ''} ${request.customer.mobileNumber ?? ''} ${request.districtName ?? ''} ${request.upazilaName ?? ''}`.toLowerCase().includes(query));
  }, [unserved, searchQuery]);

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
        categoryNames={[...ORDER_LIST_CHIPS, UNSERVED_CHIP]}
        chipCounts={chipCounts}
        isSearchCollapsed={false}
        searchPlaceholder="Search all orders..."
        // A counselor: their own orders or every order, full-width tabs above the search (the chips filter within).
        topSlot={isCounselor ? <UnderlineTabs label="অর্ডার" tabs={scopeTabs} activeId={scope} onSelect={setScope} /> : undefined}
        profileSlot={<StaffSidebarHeader user={user} action={canCreateOrders ? { label: 'New order or quotation', onClick: () => openPanel(null, 'adminOrder'), menu: newOrderMenu('adminOrder', canIssueQuotations), tone: 'warm' } : undefined} />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        {activeFilterChip === UNSERVED_CHIP && (
          <UnservedRequestsList requests={visibleUnserved} isLoading={isLoadingUnserved} selectedId={panelKind === 'adminUnserved' ? panelTarget : null} onSelect={(id) => openPanel(id, 'adminUnserved')} />
        )}
        {activeFilterChip !== UNSERVED_CHIP && isLoading && <p className="p-[16px] text-center text-[14px] font-medium text-muted">Loading orders...</p>}
        {activeFilterChip !== UNSERVED_CHIP && !isLoading && visibleOrders.length === 0 && <p className="p-[24px] text-center text-[14px] font-medium text-muted">{orders.length === 0 ? 'No orders yet.' : 'No orders match.'}</p>}
        {activeFilterChip !== UNSERVED_CHIP && visibleOrders.map((order) => (
          <OrderHistoryListItem
            key={order.id}
            order={order}
            isSelected={order.id === openOrderId}
            onSelect={(selected) => {
              selectOrder(user.id, selected.id);
              onOrderOpened();
            }}
            title={providerOrderTitle(order)}
            avatar={<CustomerAvatar order={order} />}
            // Staff see the service and the order's counselor under the title.
            isStaffList
            staffCounselor={order.counselorId ? counselorById.get(order.counselorId) ?? null : null}
            statusOverride={order.statusRequests?.length ? { text: 'অনুমোদন বাকি', className: 'text-[#b7791f]' } : order.needsAttention ? { text: 'Needs provider', className: 'text-[#d64545]' } : hasOpenRevision(order) ? { text: 'Revision', className: 'text-[#b7791f]' } : order.hasPendingExpenseClaim ? { text: 'খরচ রিভিউ', className: 'text-[#b7791f]' } : undefined}
          />
        ))}
      </div>
    </>
  );
}
