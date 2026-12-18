'use client';

import type { ReactNode } from 'react';
import { User } from '@/types/auth.types';
import { Order } from '@/types/order.types';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { AdminCreateOrderPanel } from '../admin/panels/AdminCreateOrderPanel';
import { PartnerKycBanner } from '../kyc/PartnerKycBanner';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { OrderHistoryListItem } from './OrderHistoryListItem';
import { SupportChatRow } from '../support/SupportChatRow';
import { ClientAvatar } from '../partner/ClientAvatar';
import { hasOpenRevision, partnerOrderTitle } from '../partner/partner-order-filters';
import { ORDER_LIST_CHIPS } from '../order-list-filters';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { useOrderListFiltering } from '@/hooks/useOrderListFiltering';

/*
 * The landing order list of the two roles that do the work: a partner's orders and a specialist's jobs. One
 * screen, because it is one screen — the same profile header slot, search, status chips, pinned Support row and
 * order rows; the partner's and the specialist's copies of it had drifted into 85% the same file.
 *
 * Everything that differs between the two is in VARIANT below, so the differences can be read at a glance
 * instead of by diffing two files.
 */

const VARIANT = {
  PARTNER: {
    searchPlaceholder: 'Search orders...',
    loading: 'Loading orders...',
    nothingYet: 'No orders yet.',
    nothingMatched: 'No orders match.',
    /** Until verified: where the KYC stands, with a button to it. Only the partner applies for verification. */
    showsKycBanner: true,
    /** A partner sees a running 7-day revision on the row; a specialist does not. */
    showsRevision: true,
    /** A partner's search also looks at the client's username and the main service's name. */
    searchesWidely: true,
    /** The + opens the order form as the partner's own; the keys are the ones these panels already used. */
    panel: { newOrderKey: 'order', quotationKey: 'quotation', isSpecialist: false },
  },
  SPECIALIST: {
    searchPlaceholder: 'Search my jobs...',
    loading: 'Loading your jobs...',
    nothingYet: 'No jobs yet.',
    nothingMatched: 'No jobs match.',
    showsKycBanner: false,
    showsRevision: false,
    searchesWidely: false,
    /** The order belongs to the specialist's partner, and comes back assigned to this specialist. */
    panel: { newOrderKey: 'specialist-order', quotationKey: 'specialist-quotation', isSpecialist: true },
  },
} as const;

export type JobsSidebarVariant = keyof typeof VARIANT;

interface JobsSidebarProps {
  variant: JobsSidebarVariant;
  user: User;
  orders: Order[];
  isLoading: boolean;
  /** The order whose chat is open, or null. */
  selectedOrderId: string | null;
  onSelectOrder: (order: Order) => void;
  profileSlot: ReactNode;
  onOpenAuth: () => void;
  /** Opens the pinned Support chat. */
  onOpenSupport: () => void;
  isSupportOpen: boolean;
}

export function JobsSidebar({
  variant,
  user,
  orders,
  isLoading,
  selectedOrderId,
  onSelectOrder,
  profileSlot,
  onOpenAuth,
  onOpenSupport,
  isSupportOpen,
}: JobsSidebarProps) {
  const copy = VARIANT[variant];
  const { searchQuery, setSearchQuery, activeFilterChip, setActiveFilterChip, chipCounts, visibleOrders } = useOrderListFiltering({
    orders,
    searchTextOf: (order) => {
      const client = order.client?.user;
      return copy.searchesWidely
        ? `${order.referenceCode} ${client?.name ?? ''} ${client?.username ?? ''} ${order.service?.name ?? ''} ${order.service?.category?.name ?? ''}`
        : `${order.referenceCode} ${client?.name ?? ''} ${order.service?.name ?? ''}`;
    },
  });
  const panelKind = useOrderPanelStore((state) => state.kind);
  const closePanel = useOrderPanelStore((state) => state.close);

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
        searchPlaceholder={copy.searchPlaceholder}
        profileSlot={profileSlot}
      />

      <SidebarScroll>
        {copy.showsKycBanner && <PartnerKycBanner userId={user.id} />}
        <div className="pt-[8px]">
          <SupportChatRow userId={user.id} isActive={isSupportOpen} onOpen={onOpenSupport} />
        </div>
        {isLoading && <SidebarLoading>{copy.loading}</SidebarLoading>}
        {!isLoading && visibleOrders.length === 0 && (
          <SidebarEmpty>{orders.length === 0 ? copy.nothingYet : copy.nothingMatched}</SidebarEmpty>
        )}
        {visibleOrders.map((order) => (
          <OrderHistoryListItem
            key={order.id}
            order={order}
            isSelected={order.id === selectedOrderId}
            onSelect={onSelectOrder}
            title={partnerOrderTitle(order)}
            avatar={<ClientAvatar order={order} />}
            statusOverride={
              order.statusRequests?.length
                ? { text: 'Waiting for approval', className: 'text-[#b7791f]' }
                : copy.showsRevision && hasOpenRevision(order)
                  ? { text: 'Revision', className: 'text-[#b7791f]' }
                  : undefined
            }
          />
        ))}
      </SidebarScroll>

      {/* The New order form (opened by the + on the rail or in the header): a side panel on the right. */}
      {panelKind === 'partnerOrder' && (
        <AdminCreateOrderPanel key={copy.panel.newOrderKey} adminId={user.id} booker="partner" isSpecialist={copy.panel.isSpecialist} onClose={closePanel} />
      )}
      {/* The + button's Quotation: the same form, in its Quotation mode. */}
      {panelKind === 'quotation' && (
        <AdminCreateOrderPanel key={copy.panel.quotationKey} adminId={user.id} booker="partner" isSpecialist={copy.panel.isSpecialist} initialKind="QUOTATION" onClose={closePanel} />
      )}
    </>
  );
}
