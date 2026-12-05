'use client';

import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { BrandLogo } from '../BrandLogo';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Analytics01Icon, Image01Icon, TaskDone01Icon, Medal01Icon, Invoice03Icon, Briefcase01Icon, BubbleChatIcon, MoneyBag02Icon, CustomerSupportIcon, UserGroupIcon, UserIcon, UserSharingIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { useQuery } from '@tanstack/react-query';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { providerKycService } from '@/services/provider-kyc.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { RailSelection, RailTab } from '@/types/super-app.types';
import { RAIL_GROUP_CLASS, RAIL_LOGO_CLASS, railContainerClass, railIconClass, RailUnreadBadge } from '../RailIconButton';
import { useChatUnread } from '@/hooks/useChatUnread';
import { useSupportUnreadForStaff } from '@/hooks/useSupportChat';
import { supportRoleForTab } from '../support/support-tabs';
import { useAdminRequestCounts, useAdminRequestSocket } from '@/hooks/useAdminRequests';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';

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

const SUPPORT_CHAT_TABS: Array<{ tab: RailTab; title: string; icon: IconSvgElement }> = [
  { tab: 'SUPPORT_PROVIDERS', title: 'Providers: chat & levels', icon: CustomerSupportIcon },
  { tab: 'SUPPORT_TECHNICIANS', title: 'Technicians', icon: UserGroupIcon },
  { tab: 'SUPPORT_CUSTOMERS', title: 'Chat with customers', icon: UserSharingIcon },
];

/* The staff rail: logo, Messages (all orders), then Services and the member chats when the role may use them, profile at the bottom. */
export function AdminNavigationRail({ selection, onSelectTab, profilePhoto, onOpenAccount, onGoHome, hideOnPhone = false }: AdminNavigationRailProps) {
  const { canManageServices, canChatWithMembers, canManageStaff, canManagePayouts, canViewEarnings, canManageDues, canViewLevels, canViewKyc, canManageWelcomeBanner, canChangeOrderStatus } = useStaffPermissions();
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
  const isStaffSelected = selection === 'STAFF';
  const isWithdrawalsSelected = selection === 'WITHDRAWALS';
  const isEarningsSelected = selection === 'EARNINGS';
  const isDuesSelected = selection === 'DUES';
  const isLevelsSelected = selection === 'LEVELS';
  const openKind = useOrderPanelStore((state) => state.kind);
  const closePanel = useOrderPanelStore((state) => state.close);
  const openPanel = useOrderPanelStore((state) => state.open);
  const isBannerOpen = openKind === 'adminWelcomeBanner';
  const isMessagesSelected = selection === 'CHATS' && !openKind?.startsWith('admin');
  const isApprovalsSelected = selection === 'APPROVALS';
  // Requests waiting for an admin: red counts on "অনুমোদন" and Withdrawals, live through the socket (with a popup).
  const canSeeRequests = canChangeOrderStatus || canManagePayouts;
  const { data: requestCounts } = useAdminRequestCounts(staffId, canSeeRequests);
  const selectOrder = useOrderHistoryStore((state) => state.select);
  useAdminRequestSocket(staffId, canSeeRequests, (alert) => {
    if (alert.kind === 'WITHDRAWAL') {
      onSelectTab('WITHDRAWALS');
      openPanel(alert.id, 'adminWithdrawal');
      return;
    }
    if (!alert.orderId || !staffId) return;
    onSelectTab('APPROVALS');
    selectOrder(staffId, alert.orderId);
    openPanel(alert.orderId, alert.kind === 'EXPENSE' ? 'expenseReview' : 'statusRequestReview');
  });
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

        {/* Direct chat: one icon for providers, one for customers. Each is a tab with its own list. */}
        {canChatWithMembers && SUPPORT_CHAT_TABS.map((tab) => {
          const isSelected = selection === tab.tab;
          const listRole = supportRoleForTab(tab.tab);
          const unreadCount = listRole ? (supportUnread?.[listRole] ?? 0) : 0;
          return (
            <button
              key={tab.tab}
              type="button"
              onClick={() => {
                closePanel();
                onSelectTab(tab.tab);
              }}
              title={tab.title}
              aria-label={tab.title}
              aria-current={isSelected ? 'page' : undefined}
              className={railIconClass(isSelected)}
            >
              <HugeiconsIcon icon={tab.icon} size={22} strokeWidth={isSelected ? 2 : 1.7} />
              <RailUnreadBadge count={unreadCount} />
              {/* Verification requests: the top corner, or the bottom one when unread messages hold the top. */}
              {tab.tab === 'SUPPORT_PROVIDERS' && kycRequestCount > 0 && (
                <span aria-label={`${kycRequestCount} verification requests`} className={`absolute -right-[6px] ${unreadCount > 0 ? '-bottom-[4px]' : '-top-[4px]'} flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-[4px] text-[11px] font-semibold leading-none text-white ring-2 ring-surface`}>
                  {kycRequestCount > 99 ? '99+' : kycRequestCount}
                </span>
              )}
            </button>
          );
        })}

        {/* Approvals: Work Complete, Hold, Cancel and costs waiting for an admin, with a red count. Admin only. */}
        {canChangeOrderStatus && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('APPROVALS');
            }}
            title="অনুমোদন"
            aria-label="Approvals"
            aria-current={isApprovalsSelected ? 'page' : undefined}
            className={railIconClass(isApprovalsSelected)}
          >
            <HugeiconsIcon icon={TaskDone01Icon} size={22} strokeWidth={isApprovalsSelected ? 2 : 1.7} />
            <RailUnreadBadge count={requestCounts?.approvals ?? 0} />
          </button>
        )}

        {/* Staff: office accounts (Manager, Support, HR, Counselor). Admin only. */}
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

        {/* Levels: every provider's level and the global targets. Admin edits, manager views. Staff who chat with
            providers find it in the providers tab ("চ্যাট | লেভেল"), so the icon is only for those who cannot. */}
        {canViewLevels && !canChatWithMembers && (
          <button
            type="button"
            onClick={() => {
              closePanel();
              onSelectTab('LEVELS');
            }}
            title="Levels"
            aria-label="Levels"
            aria-current={isLevelsSelected ? 'page' : undefined}
            className={railIconClass(isLevelsSelected)}
          >
            <HugeiconsIcon icon={Medal01Icon} size={22} strokeWidth={isLevelsSelected ? 2 : 1.7} />
          </button>
        )}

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
      </div>

      <button type="button" onClick={onOpenAccount} title="Profile" aria-label="Profile" className={profilePhoto ? `size-[40px] cursor-pointer overflow-hidden rounded-full border-2 ${selection === 'ACCOUNT' ? 'border-white ring-2 ring-secondary' : 'border-transparent'}` : railIconClass(selection === 'ACCOUNT')}>
        {profilePhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
          <img src={profilePhoto} alt="Account" className="size-full object-cover" />
        ) : (
          <HugeiconsIcon icon={UserIcon} size={22} strokeWidth={selection === 'ACCOUNT' ? 2 : 1.7} />
        )}
      </button>
    </aside>
  );
}
