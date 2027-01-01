'use client';

import React, { useCallback, useState } from 'react';
import { SupportDirectorySidebar } from './support/SupportDirectorySidebar';
import { supportRoleForTab, supportTabForRole } from './support/support-tabs';
import { KYC_REQUEST_FILTER } from './support/member-status';
import { useListChipRequest } from '@/store/useListChipRequest';
import { SupportHubTop } from './support/SupportHubTop';
import { SpecialistOrdersSidebar } from './specialist/SpecialistOrdersSidebar';
import { JobsSidebar } from './order-history/JobsSidebar';
import { PartnerProfileHeader } from './partner/PartnerProfileHeader';
import { AdminOrdersSidebar } from './admin/AdminOrdersSidebar';
import { AdminServicesSidebar } from './admin/AdminServicesSidebar';
import { StaffSidebar } from './admin/staff/StaffSidebar';
import { ApprovalsSidebar } from './admin/approvals/ApprovalsSidebar';
import { NotificationsSidebar } from './notifications/NotificationsSidebar';
import { RoleSidebarHeader } from './RoleSidebarHeader';
import { WithdrawalsSidebar } from './admin/withdrawals/WithdrawalsSidebar';
import { AdminEarningsSidebar } from './admin/earnings/AdminEarningsSidebar';
import { LevelsSidebar } from './admin/levels/LevelsSidebar';
import { DuesSidebar } from './admin/dues/DuesSidebar';
import { AdminSettingsSidebar } from './admin/settings/AdminSettingsSidebar';
import { ServiceList } from './ServiceList';
import { CatalogModeTabs, type CatalogMode } from './CatalogModeTabs';
import { PartnerDirectory } from './partners/PartnerDirectory';
import { usePartnerPageStore } from '@/store/usePartnerPageStore';
import type { ServiceKind } from '@/types/catalog.types';
import { ClientSidebarTop } from './ClientSidebarTop';
import { InboxSidebar } from './inbox/InboxSidebar';
import { ClientOrdersSidebar } from './order-history/ClientOrdersSidebar';
import { RailTab, ChatMessage } from '@/types/super-app.types';
import { SupportMemberRole } from '@/types/support-chat.types';
import { Order } from '@/types/order.types';
import { User } from '@/types/auth.types';
import { Service } from '@/types/service.types';
import { ChatSession } from '@/types/chat.types';
import { isStaffRole } from '@/lib/roles';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';

interface SuperAppSidebarProps {
  activeRailTab: RailTab;
  /** Staff's Support page: its list tabs switch between the three support rail tabs. */
  onSelectRailTab?: (tab: RailTab) => void;
  mobileView: 'LIST' | 'CHAT';
  setMobileView: (view: 'LIST' | 'CHAT') => void;
  isDarkMode: boolean;
  onOpenOrders: () => void;
  onOpenAuth: (mode?: 'LOGIN' | 'REGISTER') => void;
  /** Logged out: the full logo goes home and opens Company Info. */
  onBrandClick?: () => void;
  isAuthenticated: boolean;
  isPartner: boolean;
  user: User | null;
  activeRole: string | null;
  // Partner
  partnerOrders: Order[];
  isPartnerOrdersLoading: boolean;
  activeOrderId: string | null;
  setActiveOrderId: (id: string | null) => void;
  /** Opens the pinned Support chat, and whether it is the chat on screen. */
  onOpenSupport: () => void;
  /** Closes the Support chat when another chat is picked. */
  onLeaveSupport: () => void;
  isSupportOpen: boolean;
  onOpenProfile: () => void;
  onStartNewOrder: () => void;
  // Client / guest
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  setIsSearchFocused: (f: boolean) => void;
  activeFilterChip: string;
  setActiveFilterChip: (c: string) => void;
  runningServiceIds: string[];
  filteredServices: Service[];
  categoryNames: string[];
  /** The Inbox thread open in the canvas, so its row reads as selected. */
  inboxThreadId?: string | null;
  onOpenInboxThread?: (conversationId: string) => void;
  /** A partner was tapped (the directory, or an Inbox row): their page takes the middle. */
  onOpenPartner?: (userId: string) => void;
  chipLabels?: Record<string, string>;
  /** The category picture per chip, for the chips that have one. */
  chipIcons?: Record<string, string | null>;
  /** The services list's two tabs (docs/digital-service.md). */
  serviceKind: ServiceKind;
  setServiceKind: (kind: ServiceKind) => void;
  allDbServicesCount: number;
  isServicesLoading: boolean;
  activeServiceId: string | null;
  onSelectService: (s: Service) => void;
  serviceMessages: Record<string, ChatMessage[]>;
  conversationByServiceId?: Map<string, ChatSession>;
}

/* The left list. Same WhatsApp-style shell for everyone; which list fills it depends on the role and, for staff, on their permissions. */
export function SuperAppSidebar({
  activeRailTab,
  onSelectRailTab,
  mobileView,
  setMobileView,
  isDarkMode,
  onOpenOrders,
  onOpenAuth,
  onBrandClick,
  isAuthenticated,
  isPartner,
  user,
  activeRole,
  partnerOrders,
  isPartnerOrdersLoading,
  activeOrderId,
  setActiveOrderId,
  onOpenSupport,
  onLeaveSupport,
  isSupportOpen,
  onOpenProfile,
  onStartNewOrder,
  searchQuery,
  setSearchQuery,
  setIsSearchFocused,
  activeFilterChip,
  setActiveFilterChip,
  runningServiceIds,
  filteredServices,
  categoryNames,
  inboxThreadId = null,
  onOpenInboxThread,
  onOpenPartner,
  chipLabels,
  chipIcons,
  serviceKind,
  setServiceKind,
  allDbServicesCount,
  isServicesLoading,
  activeServiceId,
  onSelectService,
  serviceMessages,
  conversationByServiceId,
}: SuperAppSidebarProps) {
  const [isSearchCollapsed, setIsSearchCollapsed] = useState(false);
  /*
   * The first tab shows one of two lists (owner, 2027-01-01): the services to order, or the partners who do
   * them. The Home & Field / Digital tabs and the chips under them narrow whichever is showing.
   */
  const [catalogMode, setCatalogMode] = useState<CatalogMode>('SERVICES');
  // The Partners list has filters of its own: a main service, then one of its sub-services.
  const [partnerCategoryId, setPartnerCategoryId] = useState<string | undefined>();
  const [partnerServiceId, setPartnerServiceId] = useState<string | undefined>();
  const openPartnerId = usePartnerPageStore((state) => state.userId);
  // The staff Support page's search: kept when its tab changes (a phone number moves the page to its owner's tab).
  const [supportSearch, setSupportSearch] = useState('');
  const isStaff = isStaffRole(activeRole);
  const isSpecialist = activeRole === 'SPECIALIST';
  const { canViewServices, canChatWithMembers, canManageStaff, canManagePayouts, canViewEarnings, canManageDues, canViewLevels, canChangeOrderStatus, canEditPartnerTerms, canManageWelcomeBanner, canEditCompanyProfile } = useStaffPermissions();
  const memberChatRole = canChatWithMembers ? supportRoleForTab(activeRailTab) : null;
  const bgSidebar = isDarkMode ? 'bg-[#111b21] border-[#222e35]' : 'bg-white border-line';
  const openAuth = () => onOpenAuth('LOGIN');
  const switchSupportRole = useCallback((role: SupportMemberRole) => onSelectRailTab?.(supportTabForRole(role)), [onSelectRailTab]);

  return (
    <section
      className={`${
        mobileView === 'LIST' ? 'flex' : 'hidden md:flex'
      } flex-col w-full md:w-[320px] lg:w-[420px] border-r min-h-0 flex-1 md:flex-none md:shrink-0 md:h-full relative z-10 ${bgSidebar}`}
      style={{ fontFamily: 'var(--font-brand)' }}
    >
      {user && activeRailTab === 'INBOX' ? (
        /*
         * The Inbox (owner, 2026-12-31): a client finds a partner and messages them, the partner
         * replies, staff monitor. One list for all three; who may start a thread is the only
         * difference, and the backend enforces it as well.
         */
        <InboxSidebar
          user={user}
          isStaff={isStaff}
          readsPartnerPage={!isStaff && !isPartner && !isSpecialist}
          selectedThreadId={inboxThreadId}
          onOpenThread={(conversationId) => {
            onOpenInboxThread?.(conversationId);
            setMobileView('CHAT');
          }}
          onOpenPartner={(userId) => {
            onOpenPartner?.(userId);
            setMobileView('CHAT');
          }}
          onOpenAuth={openAuth}
        />
      ) : user && activeRailTab === 'NOTIFICATIONS' ? (
        /* The bell's own list, for every role (owner, 2026-12-10): All / Unread / Read, a row opens its order. */
        <NotificationsSidebar
          user={user}
          onOpened={() => setMobileView('CHAT')}
          onOpenAuth={openAuth}
          onOpenOrderTab={isStaff || isPartner || isSpecialist ? undefined : () => onSelectRailTab?.('ORDERS')}
          onOpenKycRequests={
            isStaff
              ? () => {
                  useListChipRequest.getState().request('MEMBERS', KYC_REQUEST_FILTER);
                  onSelectRailTab?.(supportTabForRole('PARTNER'));
                }
              : undefined
          }
          /* The same header as every other tab of this role (owner, 2026-12-10): only the list under it changes. */
          profileSlot={<RoleSidebarHeader user={user} role={activeRole} onStartNewOrder={onStartNewOrder} />}
        />
      ) : isStaff && user && memberChatRole ? (
        /* Staff: the one Support page (owner, 2026-12-07): broadcast, then "Client | Partner | Specialist"
           tabs, then the chosen list with its own search and chips. Each tab is still its own rail tab value, so the
           canvas and everything else keep working as before. */
        <SupportDirectorySidebar
          key={memberChatRole}
          user={user}
          role={memberChatRole}
          onMemberOpened={() => setMobileView('CHAT')}
          onOpenAuth={openAuth}
          topSlot={<SupportHubTop userId={user.id} role={memberChatRole} onSelectRole={(role) => onSelectRailTab?.(supportTabForRole(role))} />}
          searchQuery={supportSearch}
          onSearchChange={setSupportSearch}
          onSwitchRole={switchSupportRole}
        />
      ) : isStaff && user && canManageStaff && activeRailTab === 'STAFF' ? (
        /* Admin: office staff accounts */
        <StaffSidebar user={user} onStaffOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isStaff && user && canManageDues && activeRailTab === 'DUES' ? (
        /* Admin / manager: partners who owe, and reminders */
        <DuesSidebar user={user} onPartnerOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isStaff && user && canViewLevels && activeRailTab === 'LEVELS' ? (
        /* Admin / manager: every partner's level and the global targets */
        <LevelsSidebar user={user} onOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isStaff && user && activeRailTab === 'SETTINGS' && (canEditPartnerTerms || canManageWelcomeBanner || canEditCompanyProfile) ? (
        /* Settings: partner terms and the logged-out banner, each edited on the right */
        <AdminSettingsSidebar user={user} onOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isStaff && user && canViewEarnings && activeRailTab === 'EARNINGS' ? (
        /* Admin: the platform's earnings */
        <AdminEarningsSidebar user={user} onPartnerOpened={() => setMobileView('CHAT')} />
      ) : isStaff && user && canChangeOrderStatus && activeRailTab === 'APPROVALS' ? (
        /* Admin: Work Complete, Hold, Cancel and costs waiting for an answer */
        <ApprovalsSidebar user={user} onOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isStaff && user && canManagePayouts && activeRailTab === 'WITHDRAWALS' ? (
        /* Admin: partners' withdrawal requests */
        <WithdrawalsSidebar user={user} onWithdrawalOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isStaff && user && canViewServices && activeRailTab === 'SERVICES' ? (
        <AdminServicesSidebar user={user} onServiceOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isStaff && user ? (
        /* Staff: every order on the platform */
        <AdminOrdersSidebar user={user} onOrderOpened={() => setMobileView('CHAT')} onOpenAuth={openAuth} />
      ) : isSpecialist && user ? (
        /* Specialist: only the jobs their partner put them on */
        <SpecialistOrdersSidebar user={user} onOrderOpened={() => { onLeaveSupport(); setMobileView('CHAT'); }} onOpenAuth={openAuth} onOpenSupport={onOpenSupport} isSupportOpen={isSupportOpen} />
      ) : isPartner && user ? (
        /* Partner: profile with due + Pay Now, search, chips, one row per order */
        <JobsSidebar
          variant="PARTNER"
          user={user}
          orders={partnerOrders}
          isLoading={isPartnerOrdersLoading}
          selectedOrderId={activeOrderId}
          onSelectOrder={(order) => {
            setActiveOrderId(order.id);
            setMobileView('CHAT');
          }}
          profileSlot={<PartnerProfileHeader user={user} />}
          onOpenAuth={openAuth}
          onOpenSupport={onOpenSupport}
          isSupportOpen={isSupportOpen}
        />
      ) : activeRailTab === 'ORDERS' && isAuthenticated && user ? (
        /* Client: the Orders rail icon swaps the services list for their own orders */
        <ClientOrdersSidebar user={user} onStartNewOrder={onStartNewOrder} onOpenAuth={openAuth} onOpenProfile={onOpenProfile} onOrderOpened={() => setMobileView('CHAT')} />
      ) : (
        /* Client / guest: the services catalog */
        <>
          <ClientSidebarTop
            isAuthenticated={isAuthenticated}
            user={user}
            onStartNewOrder={onStartNewOrder}
            onOpenAuth={openAuth}
            onOpenOrders={onOpenOrders}
            onOpenAccount={onOpenProfile}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearchFocus={() => setIsSearchFocused(true)}
            onSearchBlur={() => setIsSearchFocused(false)}
            activeFilterChip={activeFilterChip}
            onSelectFilterChip={setActiveFilterChip}
            categoryNames={categoryNames}
            chipLabels={chipLabels}
            chipIcons={chipIcons}
            afterSearch={
              <CatalogModeTabs
                mode={catalogMode}
                onSelectMode={setCatalogMode}
                activeKind={serviceKind}
                onSelectKind={(kind) => {
                  setServiceKind(kind);
                  // The category and the sub-service both belong to the kind, so both start again.
                  setPartnerCategoryId(undefined);
                  setPartnerServiceId(undefined);
                }}
              />
            }
            /* The Partners list brings its own category chips (this kind's main services). */
            hideChips={catalogMode === 'PARTNERS'}
            searchPlaceholder={catalogMode === 'PARTNERS' ? 'Search partners' : undefined}
            isSearchCollapsed={isSearchCollapsed}
            onBrandClick={onBrandClick}
          />

          {catalogMode === 'PARTNERS' ? (
            <PartnerDirectory
              kind={serviceKind}
              search={searchQuery}
              categoryId={partnerCategoryId}
              serviceId={partnerServiceId}
              onPickCategory={(id) => {
                setPartnerCategoryId(id);
                // A sub-service belongs to one main service, so the picked one cannot survive the change.
                setPartnerServiceId(undefined);
              }}
              onPickService={setPartnerServiceId}
              openPartnerId={openPartnerId}
              onOpenPartner={(userId) => {
                onOpenPartner?.(userId);
                setMobileView('CHAT');
              }}
            />
          ) : (
          <ServiceList
            services={filteredServices}
            allDbServicesCount={allDbServicesCount}
            isLoading={isServicesLoading}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            activeServiceId={activeServiceId}
            onSelectService={onSelectService}
            isAuthenticated={isAuthenticated}
            user={user}
            activeRole={activeRole}
            onOpenAuth={openAuth}
            onOpenProfile={onOpenProfile}
            runningServiceIds={runningServiceIds}
            serviceMessages={serviceMessages}
            conversationByServiceId={conversationByServiceId}
            activeFilterChip={activeFilterChip}
            onScrollIntent={(intent) => setIsSearchCollapsed(intent === 'collapse')}
            isDarkMode={isDarkMode}
            onOpenSupport={onOpenSupport}
            isSupportOpen={isSupportOpen}
          />
          )}
        </>
      )}
    </section>
  );
}
