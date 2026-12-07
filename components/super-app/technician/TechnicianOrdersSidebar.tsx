'use client';

import { useMemo, useState } from 'react';
import { useRequestedOrderChip } from '@/store/useOrderListChipRequest';
import { avatarTone } from '@/lib/avatar-tone';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignIcon } from '@hugeicons/core-free-icons';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { AdminCreateOrderPanel } from '../admin/panels/AdminCreateOrderPanel';
import { useTechnicianOrders } from '@/hooks/useTechnicianOrders';
import { useOrderHistoryStore, selectOpenOrderId } from '@/store/useOrderHistoryStore';
import { User } from '@/types/auth.types';
import { CustomerSidebarTop } from '../CustomerSidebarTop';
import { OrderHistoryListItem } from '../order-history/OrderHistoryListItem';
import { CustomerAvatar } from '../provider/CustomerAvatar';
import { providerOrderTitle } from '../provider/provider-order-filters';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { ORDER_LIST_CHIPS, compareOrdersForChip, countOrdersByChip, matchesOrderListFilter } from '../order-list-filters';
import { MyRatingButton } from '../reviews/MyRatingButton';
import { ProfileTrigger } from '../ProfileTrigger';
import { SupportChatRow } from '../support/SupportChatRow';

interface TechnicianOrdersSidebarProps {
  user: User;
  onOrderOpened: () => void;
  onOpenAuth: () => void;
  /** Opens the pinned Support chat. */
  onOpenSupport: () => void;
  isSupportOpen: boolean;
}

/*
 * The technician's landing list: only the orders their provider put them on. There is no service catalog, no
 * other customers and no other providers here; the backend sends nothing else, and this list shows nothing else.
 */
export function TechnicianOrdersSidebar({ user, onOrderOpened, onOpenAuth, onOpenSupport, isSupportOpen }: TechnicianOrdersSidebarProps) {
  const { data: orders = [], isLoading } = useTechnicianOrders(user.id);
  const chipCounts = useMemo(() => countOrdersByChip(orders), [orders]);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterChip, setActiveFilterChip] = useState('All');
  // Support's call question ("about my order? yes") opens this list on the running orders.
  useRequestedOrderChip(setActiveFilterChip);
  // + (here on a phone, in the rail on a computer): a Custom order for their provider, given to this technician.
  const panelKind = useOrderPanelStore((state) => state.kind);
  const openPanel = useOrderPanelStore((state) => state.open);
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
        return `${order.referenceCode} ${customer?.name ?? ''} ${order.service?.name ?? ''}`.toLowerCase().includes(query);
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
        searchPlaceholder="Search my jobs..."
        profileSlot={
          <div className="flex items-center justify-between gap-[10px]">
          <div className="flex min-w-0 items-center gap-[10px]">
            <ProfileTrigger className="shrink-0">
              {user.profilePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
                <img src={user.profilePhoto} alt="" className="size-[44px] shrink-0 rounded-full object-cover" />
              ) : (
                <span className={`flex size-[44px] shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarTone(user.id)}`}>{(user.name || '?').charAt(0).toUpperCase()}</span>
              )}
            </ProfileTrigger>
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-[8px]">
                <ProfileTrigger className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{user.name || 'My account'}</ProfileTrigger>
                {/* Opens "আমার রিভিউ": what customers said about the jobs this technician did. */}
                <MyRatingButton userId={user.id} role="TECHNICIAN" />
              </div>
              {/* Name and role only: the phone number is not shown in the technician's header. */}
              <span className="mt-[2px] w-fit rounded-full bg-ink px-[8px] py-[1px] text-[11px] font-semibold text-white">Technician</span>
            </div>
          </div>
            <button
              type="button"
              onClick={() => openPanel(null, 'providerOrder')}
              title="New custom order"
              aria-label="New custom order"
              // The customer's new-order + (same place, same look): no white border, only btn-warm's soft shadow.
              className="btn-warm flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105"
            >
              <HugeiconsIcon icon={PlusSignIcon} size={22} strokeWidth={2.5} />
            </button>
          </div>
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px]">
        <div className="pt-[8px]">
          <SupportChatRow userId={user.id} isActive={isSupportOpen} onOpen={onOpenSupport} />
        </div>
        {isLoading && <p className="p-[16px] text-center text-[14px] font-medium text-muted">Loading your jobs...</p>}
        {!isLoading && visibleOrders.length === 0 && (
          <p className="p-[24px] text-center text-[14px] font-medium text-muted">{orders.length === 0 ? 'No jobs yet. Your provider will assign orders to you.' : 'No jobs match.'}</p>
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
            title={providerOrderTitle(order)}
            avatar={<CustomerAvatar order={order} />}
            statusOverride={order.statusRequests?.length ? { text: 'অনুমোদনের অপেক্ষায়', className: 'text-[#b7791f]' } : undefined}
          />
        ))}
      </div>
      {panelKind === 'providerOrder' && <AdminCreateOrderPanel key="technician-order" adminId={user.id} booker="provider" isTechnician onClose={closePanel} />}
    </>
  );
}
