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
import { ClientSidebarTop } from '../ClientSidebarTop';
import { OrderHistoryListItem } from '../order-history/OrderHistoryListItem';
import { ClientAvatar } from '../partner/ClientAvatar';
import { hasOpenRevision, partnerOrderTitle } from '../partner/partner-order-filters';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { FOLLOW_UP_TODAY_FILTER, STAFF_ORDER_LIST_CHIPS, UNSERVED_CHIP, compareOrdersForChip, countOrdersByChip, matchesOrderListFilter } from '../order-list-filters';
import { followUpState } from '@/lib/follow-up';
import { StaffSidebarHeader } from './AdminProfileHeader';
import { UnservedRequestsList } from './unserved/UnservedRequestsList';
import { ApprovalsSidebar } from './approvals/ApprovalsSidebar';
import { useAdminRequestCounts } from '@/hooks/useAdminRequests';
import { StaffOrdersView, useStaffOrdersViewStore } from '@/store/useStaffOrdersViewStore';
import { useUnservedRequests } from './unserved/useUnservedRequests';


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
 * The admin's landing list: the same search, status chips and rows as the partner's, but over every
 * order on the platform. The row names the order and the client; the line under it names the partner.
 */
export function AdminOrdersSidebar({ user, onOrderOpened, onOpenAuth }: { user: User; onOrderOpened: () => void; onOpenAuth: () => void }) {
  const { data: allOrders = [], isLoading } = useAdminOrders(user.id);
  const { data: counselors = [] } = useOrderCounselors(user.id);
  const isCounselor = user.role === 'COUNSELOR';
  const { canCreateOrders, canIssueQuotations, canChangeOrderStatus } = useStaffPermissions();
  /*
   * Tabs above the search (owner, 2026-12-07): a counselor's own orders, every order, and "Requests" (the requests
   * waiting for an admin, formerly the rail's "Approvals" icon) for staff who approve them. A counselor starts on their own.
   */
  const storedView = useStaffOrdersViewStore((state) => state.view);
  const setView = useStaffOrdersViewStore((state) => state.setView);
  const { data: requestCounts } = useAdminRequestCounts(user.id, canChangeOrderStatus);
  const myOrders = useMemo(() => allOrders.filter((order) => order.counselorId === user.id), [allOrders, user.id]);
  const viewTabs: ReadonlyArray<{ id: StaffOrdersView; label: string }> = [
    ...(isCounselor ? [{ id: 'MINE' as const, label: `My orders (${myOrders.length})` }] : []),
    { id: 'ALL', label: `All orders (${allOrders.length})` },
    ...(canChangeOrderStatus ? [{ id: 'REQUESTS' as const, label: `Requests (${requestCounts?.approvals ?? 0})` }] : []),
  ];
  const view: StaffOrdersView = storedView && viewTabs.some((tab) => tab.id === storedView) ? storedView : isCounselor ? 'MINE' : 'ALL';
  const tabsSlot = viewTabs.length > 1 ? <UnderlineTabs label="Orders" tabs={viewTabs} activeId={view} onSelect={setView} /> : undefined;
  // The status chips and counts follow the chosen list.
  const orders = view === 'MINE' ? myOrders : allOrders;
  const counselorById = useMemo(() => new Map(counselors.map((c) => [c.id, { id: c.id, name: c.name || 'Counselor', photo: c.profilePhoto }])), [counselors]);
  const counselorName = useMemo(() => new Map(counselors.map((c) => [c.id, c.name ?? ''])), [counselors]);
  const { data: unserved = [], isLoading: isLoadingUnserved } = useUnservedRequests(user.id);
  const openUnservedCount = unserved.filter((request) => request.status === 'OPEN').length;
  // Unserved: orders placed where no partner serves the area (Hold orders, see lib/follow-up.ts), and the open
  // requests kept before they became orders.
  const chipCounts = useMemo(() => {
    const counts = countOrdersByChip(orders, true);
    return { ...counts, [UNSERVED_CHIP]: (counts[UNSERVED_CHIP] ?? 0) + openUnservedCount };
  }, [orders, openUnservedCount]);
  const panelKind = useOrderPanelStore((state) => state.kind);
  const panelTarget = useOrderPanelStore((state) => state.orderId);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const openPanel = useOrderPanelStore((state) => state.open);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterChip, setActiveFilterChip] = useState('All');

  // Held orders (Unassigned and running holds) whose follow-up is today or overdue (lib/follow-up.ts); rechecked on every
  // list refetch.
  const followUpsToday = useMemo(() => orders.filter((order) => followUpState(order) !== null).length, [orders]);

  // A message sent or received here moves its order to the top at once (the list's refetch brings the rest).
  const activityBumps = useOrderActivityStore((state) => state.bumps);
  const visibleOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return orders
      .filter((order) => matchesOrderListFilter(order, activeFilterChip, true))
      .filter((order) => {
        if (!query) return true;
        const client = order.client?.user;
        // A pending order has no partner yet, only a stand-in, so it is not searchable by one.
        const partner = order.isAccepted ? order.partner?.user : undefined;
        const haystack = `${order.referenceCode} ${client?.name ?? ''} ${client?.username ?? ''} ${partner?.name ?? ''} ${partner?.username ?? ''} ${order.isAccepted ? order.partner?.companyName ?? '' : ''} ${order.service?.name ?? ''} ${order.counselorId ? counselorName.get(order.counselorId) ?? '' : ''}`;
        return haystack.toLowerCase().includes(query);
      })
      .sort(compareOrdersForChip(activeFilterChip, activityBumps));
  }, [orders, searchQuery, activeFilterChip, activityBumps, counselorName]);

  const visibleUnserved = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return unserved;
    return unserved.filter((request) => `${request.serviceName} ${request.client.name ?? ''} ${request.client.mobileNumber ?? ''} ${request.districtName ?? ''} ${request.upazilaName ?? ''}`.toLowerCase().includes(query));
  }, [unserved, searchQuery]);

  const header = <StaffSidebarHeader user={user} action={canCreateOrders ? { label: 'New order or quotation', onClick: () => openPanel(null, 'adminOrder'), menu: newOrderMenu('adminOrder', canIssueQuotations, true), tone: 'warm' } : undefined} />;

  // "Requests": the approvals list (its own search and chips), under the same header and tabs.
  if (view === 'REQUESTS') return <ApprovalsSidebar user={user} onOpened={onOrderOpened} onOpenAuth={onOpenAuth} topSlot={tabsSlot} profileSlot={header} />;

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
        categoryNames={[...STAFF_ORDER_LIST_CHIPS, UNSERVED_CHIP]}
        chipCounts={chipCounts}
        isSearchCollapsed={false}
        searchPlaceholder="Search all orders..."
        // The list tabs, full width above the search (the chips filter within).
        topSlot={tabsSlot}
        profileSlot={header}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        {/* Today's follow-ups (due or overdue: Unassigned and running holds) in the list shown (a counselor's own on
            My orders): one tap shows just them, soonest first; tapped again, back to All. */}
        {(followUpsToday > 0 || activeFilterChip === FOLLOW_UP_TODAY_FILTER) && (
          <button
            type="button"
            onClick={() => setActiveFilterChip(activeFilterChip === FOLLOW_UP_TODAY_FILTER ? 'All' : FOLLOW_UP_TODAY_FILTER)}
            className="mb-[8px] mt-[4px] flex w-full cursor-pointer items-center justify-between rounded-[12px] bg-[#fff4e5] px-[12px] py-[10px] text-left text-[13px] font-semibold text-[#b7791f]"
          >
            <span>{activeFilterChip === FOLLOW_UP_TODAY_FILTER ? `Today's follow-ups (${followUpsToday})` : `There are ${followUpsToday} follow-ups today`}</span>
            <span className="text-[12px] underline">{activeFilterChip === FOLLOW_UP_TODAY_FILTER ? 'All orders' : 'View'}</span>
          </button>
        )}
        {activeFilterChip !== UNSERVED_CHIP && isLoading && <p className="p-[16px] text-center text-[14px] font-medium text-muted">Loading orders...</p>}
        {activeFilterChip !== UNSERVED_CHIP && !isLoading && visibleOrders.length === 0 && <p className="p-[24px] text-center text-[14px] font-medium text-muted">{orders.length === 0 ? 'No orders yet.' : 'No orders match.'}</p>}
        {visibleOrders.map((order) => (
          <OrderHistoryListItem
            key={order.id}
            order={order}
            isSelected={order.id === openOrderId}
            onSelect={(selected) => {
              selectOrder(user.id, selected.id);
              onOrderOpened();
            }}
            title={partnerOrderTitle(order)}
            avatar={<ClientAvatar order={order} />}
            // Staff see the service and the order's counselor under the title.
            isStaffList
            staffCounselor={order.counselorId ? counselorById.get(order.counselorId) ?? null : null}
<<<<<<< Updated upstream
            statusOverride={order.statusRequests?.length ? { text: 'অনুমোদন বাকি', className: 'text-[#b7791f]' } : order.needsAttention ? { text: 'Needs partner', className: 'text-[#d64545]' } : hasOpenRevision(order) ? { text: 'Revision', className: 'text-[#b7791f]' } : order.hasPendingExpenseClaim ? { text: 'খরচ রিভিউ', className: 'text-[#b7791f]' } : undefined}
=======
            statusOverride={order.statusRequests?.length ? { text: 'Approval pending', className: 'text-[#b7791f]' } : order.needsAttention ? { text: 'Needs partner', className: 'text-[#d64545]' } : hasOpenRevision(order) ? { text: 'Revision', className: 'text-[#b7791f]' } : order.hasPendingExpenseClaim ? { text: 'Expense review', className: 'text-[#b7791f]' } : undefined}
>>>>>>> Stashed changes
          />
        ))}
        {/* Unserved: the orders above, then the requests kept before such orders became Hold orders. */}
        {activeFilterChip === UNSERVED_CHIP && visibleUnserved.length > 0 && visibleOrders.length > 0 && (
          <p className="px-[4px] pb-[6px] pt-[12px] text-[12px] font-semibold text-muted">Earlier requests</p>
        )}
        {activeFilterChip === UNSERVED_CHIP && (isLoadingUnserved || visibleUnserved.length > 0 || visibleOrders.length === 0) && (
          <UnservedRequestsList requests={visibleUnserved} isLoading={isLoadingUnserved} selectedId={panelKind === 'adminUnserved' ? panelTarget : null} onSelect={(id) => openPanel(id, 'adminUnserved')} />
        )}
      </div>
    </>
  );
}
