'use client';

import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { PlusMenuButton, PlusMenuItem } from './PlusMenuButton';
import { BrandLogo } from './BrandLogo';
import { ReactNode } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { BubbleChatIcon, PlusSignIcon, ShoppingBag02Icon, UserIcon } from '@hugeicons/core-free-icons';
import { RailSelection, RailTab } from '@/types/super-app.types';
import { RAIL_GROUP_CLASS, RAIL_LOGO_CLASS, railContainerClass, RailIconButton, railIconClass, RailUnreadBadge } from './RailIconButton';
import { MarketplaceRailButton } from './MarketplaceRailButton';
import { InboxRailButton } from './inbox/InboxRailButton';
import { NotificationBell } from './notifications/NotificationBell';
import { useChatUnread } from '@/hooks/useChatUnread';
import { useMySupportThread } from '@/hooks/useSupportChat';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/lib/i18n';

interface ClientNavigationRailProps {
  isAuthenticated: boolean;
  /** The selected icon sits in the secondary-green circle with a white border. */
  selection: RailSelection;
  onSelectTab: (tab: RailTab) => void;
  /** Signed-in only: the + above the profile picture starts a new order. */
  onStartNewOrder?: () => void;
  /** Partners: the + offers a choice (New order or Quotation) instead of starting an order at once. */
  newMenu?: PlusMenuItem[];
  profilePhoto?: string | null;
  /** Guest: the join / log-in panel. Signed in: the Edit Profile panel. */
  onOpenAccount: () => void;
  runningCount?: number;
  accountTitle: string;
  /** Partners only have the Messages tab; clients also get Orders. */
  showOrdersTab?: boolean;
  /** Partners: the team button, drawn right above the profile picture. */
  teamSlot?: ReactNode;
  /** The logo: back to the fresh home screen (nothing open). */
  onGoHome?: () => void;
  /** Phones: true while a chat fills the screen, so the bottom bar steps aside. */
  hideOnPhone?: boolean;
}

/*
 * Client rail from the Figma design: chats, orders and account only. The icons are Hugeicons (RailIconButton):
 * the selected one sits in a secondary-green circle with a white border, the others have no circle.
 */
export function ClientNavigationRail({
  isAuthenticated,
  selection,
  onSelectTab,
  onStartNewOrder,
  newMenu,
  profilePhoto,
  onOpenAccount,
  runningCount = 0,
  accountTitle,
  showOrdersTab = true,
  teamSlot,
  onGoHome,
  hideOnPhone = false,
}: ClientNavigationRailProps) {
  const t = useT();
  // The Support chat is a row of the chat list, so Chats stays lit while it is open.
  const isChatsSelected = selection === 'CHATS' || selection === 'SUPPORT';
  // Every unread message lives under Chats (order chats and the Support row): its count sits on that icon, so a
  // message is seen from any tab or panel.
  const userId = useAuthStore((state) => state.user?.id);
  const orderUnread = useChatUnread().total;
  const { data: support } = useMySupportThread(userId ?? '', isAuthenticated && Boolean(userId));
  const unreadCount = isAuthenticated ? orderUnread + (support?.unreadCount ?? 0) : 0;

  return (
    // Phones: a few icons, spread evenly along the bottom bar (both groups give their icons to the bar itself).
    <aside className={`${railContainerClass(hideOnPhone)} max-md:justify-around`}>
      <div className={`${RAIL_GROUP_CLASS} max-md:contents`}>
        {/* The app logo heads the rail in every role. */}
        {/* Centred in a bar as tall as the headers beside it, so the logo sits on the same line as their titles. */}
        <div className={`${RAIL_LOGO_CLASS} ${HEADER_BAR_HEIGHT_CLASS}`}>
          {/* Home, and the Company Info drawer opens with it (owner, 2026-12-10); the guest header's full logo is plain home. */}
          <button type="button" onClick={onGoHome} title={t('Home · Company Info')} aria-label={t('Home and company info')} className="cursor-pointer">
            <BrandLogo priority />
          </button>
        </div>

        <RailIconButton icon={BubbleChatIcon} label={t('Chats & Services')} isActive={isChatsSelected} onClick={() => onSelectTab('CHATS')} badge={<RailUnreadBadge count={unreadCount} />} />

        {showOrdersTab && (
        /*
         * A guest's Orders icon stays live and opens the login drawer (owner, 2026-12-29): only what the app does
         * not have yet is faded, never something a login would open. The orders API still rejects an
         * unauthenticated request on its own.
         */
        <RailIconButton
          icon={ShoppingBag02Icon}
          label={isAuthenticated ? t('My Orders & History') : t('Log in to view your orders')}
          isActive={selection === 'ORDERS'}
          onClick={() => (isAuthenticated ? onSelectTab('ORDERS') : onOpenAccount())}
          badge={isAuthenticated && runningCount > 0 ? <span className="absolute right-0 top-0 size-[10px] rounded-full bg-primary ring-2 ring-white" /> : undefined}
        />
        )}

        {/*
         * The Inbox: a client messages a partner outside any order, and the partner replies (owner,
         * 2026-12-31). It needs an account, so a guest's tap opens the login drawer instead, exactly as
         * Orders does above — a guest sees a live icon, never a faded one, for anything a login opens.
         */}
        <InboxRailButton
          isActive={selection === 'INBOX'}
          onClick={() => (isAuthenticated ? onSelectTab('INBOX') : onOpenAccount())}
          countUnread={isAuthenticated}
        />

        {/* Not open yet, and the same for every role: faded, and it says so when tapped. */}
        <MarketplaceRailButton />

        {/* The bell: its own list in the middle column, like Chats and Orders (owner, 2026-12-10). */}
        {isAuthenticated && <NotificationBell isActive={selection === 'NOTIFICATIONS'} onClick={() => onSelectTab('NOTIFICATIONS')} />}
      </div>

      <div className="flex shrink-0 items-center gap-[12px] max-md:contents md:flex-col">
        {/* Partner only: "My team", right above the profile picture. */}
        {isAuthenticated && teamSlot}
        {isAuthenticated && newMenu ? (
          <PlusMenuButton items={newMenu} label={t('New order or quotation')} opens="right" />
        ) : onStartNewOrder && (
          <button
            type="button"
            onClick={onStartNewOrder}
            title={t('Start a new order')}
            aria-label={t('Start a new order')}
            className="btn-raised flex size-[40px] cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-transform hover:scale-105"
          >
            <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2.5} />
          </button>
        )}
        <button
          type="button"
          onClick={onOpenAccount}
          title={accountTitle}
          aria-current={selection === 'ACCOUNT' ? 'page' : undefined}
          className={isAuthenticated && profilePhoto ? `size-[40px] cursor-pointer overflow-hidden rounded-full border-2 ${selection === 'ACCOUNT' ? 'border-white ring-2 ring-secondary' : 'border-transparent'}` : railIconClass(selection === 'ACCOUNT')}
        >
          {isAuthenticated && profilePhoto ? (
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
