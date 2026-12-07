'use client';

import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { BrandLogo } from '../BrandLogo';
import { HugeiconsIcon } from '@hugeicons/react';
import { Analytics01Icon, Image01Icon, LegalDocument01Icon, Invoice03Icon, Briefcase01Icon, BubbleChatIcon, MoneyBag02Icon, CustomerSupportIcon, Megaphone01Icon, UserIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { useQuery } from '@tanstack/react-query';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { providerKycService } from '@/services/provider-kyc.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { RailSelection, RailTab } from '@/types/super-app.types';
import { RAIL_GROUP_CLASS, RAIL_LOGO_CLASS, railContainerClass, railIconClass, RailUnreadBadge } from '../RailIconButton';
import { useChatUnread } from '@/hooks/useChatUnread';
import { useSupportUnreadForStaff } from '@/hooks/useSupportChat';
import { DEFAULT_SUPPORT_TAB, supportRoleForTab } from '../support/support-tabs';
import { useAdminRequestCounts, useAdminRequestSocket } from '@/hooks/useAdminRequests';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useStaffOrdersViewStore } from '@/store/useStaffOrdersViewStore';

interface AdminNavigationRailProps {
  selection: RailSelection;
  onSelectTab: (tab: RailTab) => void;
  profilePhoto?: string | null;
  onOpenAccount: () => void;
  /** The logo: back to the fresh home screen (nothing open). */
  onGoHome?: () => void;
  /** Phones: true while an order or chat fills the screen, so the bottom bar steps aside. */
  hideOnPhone?: boolean;
}

/* The staff rail: logo, Messages (all orders), then Services and the member chats when the role may use them, profile at the bottom. */
export function AdminNavigationRail({ selection, onSelectTab, profilePhoto, onOpenAccount, onGoHome, hideOnPhone = false }: AdminNavigationRailProps) {
  const { canManageServices, canChatWithMembers, canManageStaff, canManagePayouts, canViewEarnings, canManageDues, canViewKyc, canReviewKyc, canManageWelcomeBanner, canChangeOrderStatus, canSendBroadcasts } = useStaffPermissions();
  const staffId = useAuthStore((state) => state.user?.id);
  // Providers' verifications waiting for an admin: a count on the providers icon.
  const { data: kycRequestCount = 0 } = useQuery({
    queryKey: ['kyc-request-count', staffId],
    queryFn: providerKycService.countRequests,
    enabled: Boolean(staffId) && canViewKyc && canChatWithMembers,
    refetchInterval: 30000,
  });
  // Unread messages: order chats I am in (on All orders) and each member list's support chats (on its icon).
  const orderUnread = useChatUnread().total;
  const { data: supportUnread } = useSupportUnreadForStaff(staffId, canChatWithMembers);
  const supportUnreadTotal = (supportUnread?.CUSTOMER ?? 0) + (supportUnread?.PROVIDER ?? 0) + (supportUnread?.TECHNICIAN ?? 0);
  const isSupportSelected = supportRoleForTab(selection as RailTab) !== null;
  const isStaffSelected = selection === 'STAFF';
  const isWithdrawalsSelected = selection === 'WITHDRAWALS';
  const isEarningsSelected = selection === 'EARNINGS';
  const isDuesSelected = selection === 'DUES';
  const openKind = useOrderPanelStore((state) => state.kind);
  const closePanel = useOrderPanelStore((state) => state.close);
  const openPanel = useOrderPanelStore((state) => state.open);
  const isBannerOpen = openKind === 'adminWelcomeBanner';
  const isTermsOpen = openKind === 'adminProviderTerms';
  const isBroadcastOpen = openKind === 'adminBroadcast';
  const isMessagesSelected = selection === 'CHATS' && !openKind?.startsWith('admin');
  // Requests waiting for an admin: counts on All orders (its "রিকোয়েস্ট" tab) and Withdrawals, live through the socket
  // (with a popup).
  const canSeeRequests = canChangeOrderStatus || canManagePayouts;
  const { data: requestCounts } = useAdminRequestCounts(staffId, canSeeRequests);
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const setOrdersView = useStaffOrdersViewStore((state) => state.setView);
  useAdminRequestSocket(staffId, canSeeRequests, (alert) => {
    if (alert.kind === 'WITHDRAWAL') {
      onSelectTab('WITHDRAWALS');
      openPanel(alert.id, 'adminWithdrawal');
      return;
    }
    if (!alert.orderId || !staffId) return;
    onSelectTab('CHATS');
    setOrdersView('REQUESTS');
    selectOrder(staffId, alert.orderId);
    openPanel(alert.orderId, alert.kind === 'EXPENSE' ? 'expenseReview' : 'statusRequestReview');
  });
  const approvalCount = canChangeOrderStatus ? requestCounts?.approvals ?? 0 : 0;
  // The service form is a panel of the Services tab itself, so it keeps the tab highlighted.
  const isServicesSelected = selection === 'SERVICES' && (!openKind?.startsWith('admin') || openKind === 'adminService');

  return (
    <aside className={railContainerClass(hideOnPhone)}>
      {/* Phones: many icons, so the row scrolls sideways (with room at its ends for the count badges). */}
      <div className={`${RAIL_GROUP_CLASS} max-md:py-[6px] max-md:pl-[2px] max-md:pr-[8px]`}>
        <div className={`${RAIL_LOGO_CLASS} ${HEADER_BAR_HEIGHT_CLASS}`}>
          <button type="button" onClick={onGoHome} title="Home" aria-label="Home" className="cursor-pointer">
            <BrandLogo priority />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            closePanel();
            onSelectTab('CHATS');
          }}
          title="All orders"
          aria-label="All orders"
          aria-current={isMessagesSelected ? 'page' : undefined}
          className={railIconClass(isMessagesSelected)}
        >
          <HugeiconsIcon icon={BubbleChatIcon} size={22} strokeWidth={isMessagesSelected ? 2 : 1.7} />
          <RailUnreadBadge count={orderUnread} />
          {/* Requests waiting for an admin (the "রিকোয়েস্ট" tab): the top corner, or the bottom one when unread
              messages hold the top. */}
          {approvalCount > 0 && (
            <span aria-label={` requests waiting`} className={`absolute -right-[6px] ${orderUnread > 0 ? '-bottom-[4px]' : '-top-[4px]'} flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d64545] px-[4px] text-[11px] font-bold leading-none text-white ring-2 ring-surface`}>
              {approvalCount > 99 ? '99+' : approvalCount}
            </span>
          )}
        </button>

        {/* Services: a tab of its own. The list takes the left side and the editor the right. */}
        {canManageServices && (
        <button
          type="button"
          onClick={() => {
            closePanel();
            onSelectTab('SERVICES');
          }}
          title="Services"
          aria-label="Services"
          aria-current={isServicesSelected ? 'page' : undefined}
          className={railIconClass(isServicesSelected)}
        >
          <HugeiconsIcon icon={Wrench01Icon} size={22} strokeWidth={isServicesSelected ? 2 : 1.7} />
        </button>
        )}

        {/* Support: one icon for the one Support page (owner, 2026-12-07), whose tabs are customers, providers and
            technicians. Unread is the three lists together; verification requests keep their own count. */}
        {canChatWithMembers && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              if (!isSupportSelected) onSelectTab(DEFAULT_SUPPORT_TAB);
            }}
            title="Support"
            aria-label="Support"
            aria-current={isSupportSelected ? 'page' : undefined}
            className={railIconClass(isSupportSelected)}
          >
            <HugeiconsIcon icon={CustomerSupportIcon} size={22} strokeWidth={isSupportSelected ? 2 : 1.7} />
            <RailUnreadBadge count={supportUnreadTotal} />
            {/* Verification requests: the top corner, or the bottom one when unread messages hold the top. */}
            {kycRequestCount > 0 && (
              <span aria-label={`${kycRequestCount} verification requests`} className={`absolute -right-[6px] ${supportUnreadTotal > 0 ? '-bottom-[4px]' : '-top-[4px]'} flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-[4px] text-[11px] font-semibold leading-none text-white ring-2 ring-surface`}>
                {kycRequestCount > 99 ? '99+' : kycRequestCount}
              </span>
            )}
          </button>
        )}


        {/* Dues: providers who owe the platform, and reminders. Admin and manager. */}
        {canManageDues && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('DUES');
            }}
            title="Dues"
            aria-label="Dues"
            aria-current={isDuesSelected ? 'page' : undefined}
            className={railIconClass(isDuesSelected)}
          >
            <HugeiconsIcon icon={Invoice03Icon} size={22} strokeWidth={isDuesSelected ? 2 : 1.7} />
          </button>
        )}

        {/* Levels are hidden from the app (owner, 2026-12-07): they keep working on the server as saved. */}

        {/* Earnings: the platform's commission income. Admin only. */}
        {canViewEarnings && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('EARNINGS');
            }}
            title="Earnings"
            aria-label="Earnings"
            aria-current={isEarningsSelected ? 'page' : undefined}
            className={railIconClass(isEarningsSelected)}
          >
            <HugeiconsIcon icon={Analytics01Icon} size={22} strokeWidth={isEarningsSelected ? 2 : 1.7} />
          </button>
        )}

        {/* Withdrawals: providers asking for their wallet money. Admin only. */}
        {canManagePayouts && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('WITHDRAWALS');
            }}
            title="Withdrawals"
            aria-label="Withdrawals"
            aria-current={isWithdrawalsSelected ? 'page' : undefined}
            className={railIconClass(isWithdrawalsSelected)}
          >
            <HugeiconsIcon icon={MoneyBag02Icon} size={22} strokeWidth={isWithdrawalsSelected ? 2 : 1.7} />
            <RailUnreadBadge count={requestCounts?.withdrawals ?? 0} />
          </button>
        )}

        {/* The logged-out welcome banner: pictures, videos and audio visitors see before they log in. Admin only.
            A panel on the right, so the list on the left stays as it is. */}
        {canManageWelcomeBanner && (
          <button
            type="button"
            onClick={() => (isBannerOpen ? closePanel() : openPanel(null, 'adminWelcomeBanner'))}
            title="লগইনের আগের ব্যানার"
            aria-label="Welcome banner"
            aria-current={isBannerOpen ? 'page' : undefined}
            className={railIconClass(isBannerOpen)}
          >
            <HugeiconsIcon icon={Image01Icon} size={22} strokeWidth={isBannerOpen ? 2 : 1.7} />
          </button>
        )}

        {/* The terms providers accept, edited in a panel on the right (owner, 2026-12-07: moved here from the hidden
            levels view). Admin only, as before; the backend lets only ADMIN publish. */}
        {canReviewKyc && (
          <button
            type="button"
            onClick={() => (isTermsOpen ? closePanel() : openPanel(null, 'adminProviderTerms'))}
            title="প্রোভাইডারের শর্তাবলি"
            aria-label="Provider terms"
            aria-current={isTermsOpen ? 'page' : undefined}
            className={railIconClass(isTermsOpen)}
          >
            <HugeiconsIcon icon={LegalDocument01Icon} size={22} strokeWidth={isTermsOpen ? 2 : 1.7} />
          </button>
        )}
      </div>

      {/* The bottom of the rail, kept together: Staff, then the broadcast icon, then the profile photo. */}
      <div className="flex shrink-0 items-center gap-[10px] md:flex-col">
      {/* Staff: office accounts (Manager, Support, HR, Counselor). Admin only. At the bottom, above the broadcast icon
          (owner, 2026-12-07). */}
      {canManageStaff && (
        <button
          type="button"
          onClick={() => {
            closePanel();
            onSelectTab('STAFF');
          }}
          title="Staff"
          aria-label="Staff"
          aria-current={isStaffSelected ? 'page' : undefined}
          className={railIconClass(isStaffSelected)}
        >
          <HugeiconsIcon icon={Briefcase01Icon} size={22} strokeWidth={isStaffSelected ? 2 : 1.7} />
        </button>
      )}

      {/* "সবাইকে মেসেজ পাঠান": an offer or notice to many people, now or at a set time (owner, 2026-12-07: moved here,
          just above the profile photo). The open support list is the first audience; customers otherwise. */}
      {canSendBroadcasts && (
        <button
          type="button"
          onClick={() => (isBroadcastOpen ? closePanel() : openPanel(supportRoleForTab(selection as RailTab) ?? 'CUSTOMER', 'adminBroadcast'))}
          title="সবাইকে মেসেজ পাঠান"
          aria-label="সবাইকে মেসেজ পাঠান"
          aria-current={isBroadcastOpen ? 'page' : undefined}
          className={`${railIconClass(isBroadcastOpen)}`}
        >
          <HugeiconsIcon icon={Megaphone01Icon} size={22} strokeWidth={isBroadcastOpen ? 2 : 1.7} />
        </button>
      )}

      <button type="button" onClick={onOpenAccount} title="Profile" aria-label="Profile" className={profilePhoto ? `size-[40px] cursor-pointer overflow-hidden rounded-full border-2 ${selection === 'ACCOUNT' ? 'border-white ring-2 ring-secondary' : 'border-transparent'}` : railIconClass(selection === 'ACCOUNT')}>
        {profilePhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
          <img src={profilePhoto} alt="Account" className="size-full object-cover" />
        ) : (
          <HugeiconsIcon icon={UserIcon} size={22} strokeWidth={selection === 'ACCOUNT' ? 2 : 1.7} />
        )}
      </button>
      </div>
    </aside>
  );
}
