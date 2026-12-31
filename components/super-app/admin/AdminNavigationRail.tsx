'use client';

import { useDueCashRequestSocket } from '@/hooks/useDueCash';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { BrandLogo } from '../BrandLogo';
import { HugeiconsIcon } from '@hugeicons/react';
import { Analytics01Icon, Settings02Icon, Briefcase01Icon, BubbleChatIcon, MoneyBag02Icon, CustomerSupportIcon, Megaphone01Icon, UserIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { useQuery } from '@tanstack/react-query';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { partnerKycService } from '@/services/partner-kyc.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { RailSelection, RailTab } from '@/types/super-app.types';
import { RAIL_GROUP_CLASS, RAIL_LOGO_CLASS, railContainerClass, railIconClass, RailUnreadBadge } from '../RailIconButton';
import { MarketplaceRailButton } from '../MarketplaceRailButton';
import { InboxRailButton } from '../inbox/InboxRailButton';
import { NotificationBell } from '../notifications/NotificationBell';
import { useChatUnread } from '@/hooks/useChatUnread';
import { useSupportUnreadForStaff } from '@/hooks/useSupportChat';
import { DEFAULT_SUPPORT_TAB, supportRoleForTab } from '../support/support-tabs';
import { useAdminRequestCounts, useAdminRequestSocket } from '@/hooks/useAdminRequests';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useStaffOrdersViewStore } from '@/store/useStaffOrdersViewStore';
import { CounselorReportButton } from './counselor-report/CounselorReportButton';
import { useT } from '@/lib/i18n';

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
  const { canViewServices, canChatWithMembers, canManageStaff, canManagePayouts, canViewEarnings, canViewKyc, canEditPartnerTerms, canManageWelcomeBanner, canEditCompanyProfile, canChangeOrderStatus, canSendBroadcasts } = useStaffPermissions();
  const t = useT();
  const staffId = useAuthStore((state) => state.user?.id);
  const isCounselor = useAuthStore((state) => state.user?.role === 'COUNSELOR');
  // Partners' verifications waiting for an admin: a count on the partners icon.
  const { data: kycRequestCount = 0 } = useQuery({
    queryKey: ['kyc-request-count', staffId],
    queryFn: partnerKycService.countRequests,
    enabled: Boolean(staffId) && canViewKyc && canChatWithMembers,
    refetchInterval: 30000,
  });
  // Unread messages: order chats I am in (on All orders) and each member list's support chats (on its icon).
  const orderUnread = useChatUnread().total;
  const { data: supportUnread } = useSupportUnreadForStaff(staffId, canChatWithMembers);
  const supportUnreadTotal = (supportUnread?.CLIENT ?? 0) + (supportUnread?.PARTNER ?? 0) + (supportUnread?.SPECIALIST ?? 0);
  const isSupportSelected = supportRoleForTab(selection as RailTab) !== null;
  const isStaffSelected = selection === 'STAFF';
  const isWithdrawalsSelected = selection === 'WITHDRAWALS';
  const isEarningsSelected = selection === 'EARNINGS';
  const openKind = useOrderPanelStore((state) => state.kind);
  const closePanel = useOrderPanelStore((state) => state.close);
  const openPanel = useOrderPanelStore((state) => state.open);
  // The settings tab keeps its icon lit while its editors are open on the right.
  const isSettingsSelected = selection === 'SETTINGS';
  const isBroadcastOpen = openKind === 'adminBroadcast';
  const isMessagesSelected = selection === 'CHATS' && !openKind?.startsWith('admin');
  // Requests waiting for an admin: counts on All orders (its "Requests" tab) and Withdrawals, live through the socket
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
  // A partner paid cash to this person (the counselor of their latest cash order, or an admin): a popup opening the
  // "Requests" list, where the row has "I received the money" / "I did not get it", and the order's details (owner, 2026-12-09).
  useDueCashRequestSocket(staffId, (orderId) => {
    if (!staffId) return;
    onSelectTab('CHATS');
    setOrdersView('REQUESTS');
    if (!orderId) return;
    selectOrder(staffId, orderId);
    openPanel(orderId, 'orderDetails');
  });
  const approvalCount = canChangeOrderStatus ? requestCounts?.approvals ?? 0 : 0;
  // The service form is a panel of the Services tab itself, so it keeps the tab highlighted.
  const isServicesSelected = selection === 'SERVICES' && (!openKind?.startsWith('admin') || openKind === 'adminService');

  return (
    <aside className={railContainerClass(hideOnPhone)}>
      {/* Phones: many icons, so the row scrolls sideways (with room at its ends for the count badges). */}
      <div className={`${RAIL_GROUP_CLASS} max-md:py-[6px] max-md:pl-[2px] max-md:pr-[8px]`}>
        <div className={`${RAIL_LOGO_CLASS} ${HEADER_BAR_HEIGHT_CLASS}`}>
          {/* Home, and the Company Info drawer opens with it (owner, 2026-12-10); the guest header's full logo is plain home. */}
          <button type="button" onClick={onGoHome} title={t('Home · Company Info')} aria-label={t('Home and company info')} className="cursor-pointer">
            <BrandLogo priority />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            closePanel();
            onSelectTab('CHATS');
          }}
          title={t('All orders')}
          aria-label={t('All orders')}
          aria-current={isMessagesSelected ? 'page' : undefined}
          className={railIconClass(isMessagesSelected)}
        >
          <HugeiconsIcon icon={BubbleChatIcon} size={22} strokeWidth={isMessagesSelected ? 2 : 1.7} />
          <RailUnreadBadge count={orderUnread} />
          {/* Requests waiting for an admin (the "Requests" tab): the top corner, or the bottom one when unread
              messages hold the top. */}
          {approvalCount > 0 && (
            <span aria-label={` requests waiting`} className={`absolute -right-[6px] ${orderUnread > 0 ? '-bottom-[4px]' : '-top-[4px]'} flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d64545] px-[4px] text-[11px] font-bold leading-none text-white ring-2 ring-surface`}>
              {approvalCount > 99 ? '99+' : approvalCount}
            </span>
          )}
        </button>

        {/* Services: a tab of its own. The list takes the left side and the editor the right. */}
        {canViewServices && (
        <button
          type="button"
          onClick={() => {
            closePanel();
            onSelectTab('SERVICES');
          }}
          title={t('Services')}
          aria-label={t('Services')}
          aria-current={isServicesSelected ? 'page' : undefined}
          className={railIconClass(isServicesSelected)}
        >
          <HugeiconsIcon icon={Wrench01Icon} size={22} strokeWidth={isServicesSelected ? 2 : 1.7} />
        </button>
        )}

        {/* Support: one icon for the one Support page (owner, 2026-12-07), whose tabs are clients, partners and
            specialists. Unread is the three lists together; verification requests keep their own count. */}
        {canChatWithMembers && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              if (!isSupportSelected) onSelectTab(DEFAULT_SUPPORT_TAB);
            }}
            title={t('Support')}
            aria-label={t('Support')}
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


        {/* Levels are hidden from the app (owner, 2026-12-07): they keep working on the server as saved. */}

        {/* Earnings: the platform's commission income. Admin only. */}
        {canViewEarnings && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('EARNINGS');
            }}
            title={t('Earnings')}
            aria-label={t('Earnings')}
            aria-current={isEarningsSelected ? 'page' : undefined}
            className={railIconClass(isEarningsSelected)}
          >
            <HugeiconsIcon icon={Analytics01Icon} size={22} strokeWidth={isEarningsSelected ? 2 : 1.7} />
          </button>
        )}

        {/* Withdrawals: partners asking for their wallet money. Admin only. */}
        {canManagePayouts && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('WITHDRAWALS');
            }}
            title={t('Withdrawals')}
            aria-label={t('Withdrawals')}
            aria-current={isWithdrawalsSelected ? 'page' : undefined}
            className={railIconClass(isWithdrawalsSelected)}
          >
            <HugeiconsIcon icon={MoneyBag02Icon} size={22} strokeWidth={isWithdrawalsSelected ? 2 : 1.7} />
            <RailUnreadBadge count={requestCounts?.withdrawals ?? 0} />
          </button>
        )}

        {/* Settings (owner, 2026-12-07): the partner terms and the logged-out banner in one list on the left, each
            edited on the right. Shown when the staff member may edit either. */}
        {(canEditPartnerTerms || canManageWelcomeBanner || canEditCompanyProfile) && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('SETTINGS');
            }}
            title={t('Settings: terms and banner')}
            aria-label={t('Settings')}
            aria-current={isSettingsSelected ? 'page' : undefined}
            className={railIconClass(isSettingsSelected)}
          >
            <HugeiconsIcon icon={Settings02Icon} size={22} strokeWidth={isSettingsSelected ? 2 : 1.7} />
          </button>
        )}

        {/*
         * The Inbox, for monitoring (owner, 2026-12-31): every message a client and a partner send each
         * other outside an order, read-only. No count on it — the backend's unread is the *viewer's* own,
         * so a staff member who has opened none of them would wear a badge of every thread in the system.
         */}
        <InboxRailButton
          isActive={selection === 'INBOX'}
          onClick={() => {
            closePanel();
            onSelectTab('INBOX');
          }}
          countUnread={false}
        />

        {/* Not open yet, and the same for every role: faded, and it says so when tapped. */}
        <MarketplaceRailButton />

        {/* The bell: what the platform has told this staff member, in its own list (owner, 2026-12-10). */}
        {staffId && (
          <NotificationBell
            isActive={selection === 'NOTIFICATIONS'}
            onClick={() => {
              closePanel();
              onSelectTab('NOTIFICATIONS');
            }}
          />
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
          title={t('Staff')}
          aria-label={t('Staff')}
          aria-current={isStaffSelected ? 'page' : undefined}
          className={railIconClass(isStaffSelected)}
        >
          <HugeiconsIcon icon={Briefcase01Icon} size={22} strokeWidth={isStaffSelected ? 2 : 1.7} />
        </button>
      )}

      {/* "Message everyone": an offer or notice to many people, now or at a set time (owner, 2026-12-07: moved here,
          just above the profile photo). The open support list is the first audience; clients otherwise. */}
      {canSendBroadcasts && (
        <button
          type="button"
          onClick={() => (isBroadcastOpen ? closePanel() : openPanel(supportRoleForTab(selection as RailTab) ?? 'CLIENT', 'adminBroadcast'))}
          title={t('Send to everyone: a notification or a message')}
          aria-label={t('Send to everyone')}
          aria-current={isBroadcastOpen ? 'page' : undefined}
          className={`${railIconClass(isBroadcastOpen)}`}
        >
          <HugeiconsIcon icon={Megaphone01Icon} size={22} strokeWidth={isBroadcastOpen ? 2 : 1.7} />
        </button>
      )}

      {/* A counselor's income and expenses, just above their profile (owner, 2026-12-08). */}
      {isCounselor && staffId && <CounselorReportButton userId={staffId} />}

      <button type="button" onClick={onOpenAccount} title={t('Profile')} aria-label={t('Profile')} className={profilePhoto ? `size-[40px] cursor-pointer overflow-hidden rounded-full border-2 ${selection === 'ACCOUNT' ? 'border-white ring-2 ring-secondary' : 'border-transparent'}` : railIconClass(selection === 'ACCOUNT')}>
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
