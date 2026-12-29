'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { LoadingState } from '@/components/ui/BrandLoader';
import { useNotifications } from '@/hooks/useNotifications';
import { ordersService } from '@/services/orders.service';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User } from '@/types/auth.types';
import { AppNotification } from '@/types/notification.types';
import { ClientSidebarTop } from '../ClientSidebarTop';
import { SupportAvatar } from '../support/SupportAvatar';
import { SidebarScroll } from '../SidebarList';
import { translate, useT } from '@/lib/i18n';

const ALL = 'All';
const UNREAD = 'Unread';
const READ = 'Read';
const FILTERS = [UNREAD, READ];

const shortTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/*
 * The bell's list, in the middle column like every other rail tab (owner, 2026-12-10): everything the platform has
 * told this person, newest first, with All / Unread / Read chips and the search. A row opens what it is about — the
 * order, with its details on the right, exactly as the request list does — and is marked read.
 */
export function NotificationsSidebar({
  user,
  onOpened,
  onOpenAuth,
  onOpenOrderTab,
  onOpenKycRequests,
  profileSlot,
}: {
  user: User;
  onOpened: () => void;
  onOpenAuth: () => void;
  /** Clients keep their orders in their own tab: the row switches to it before opening the order. */
  onOpenOrderTab?: () => void;
  /** Staff only: a verification request line opens the partners list on its "Verification request" chip. */
  onOpenKycRequests?: () => void;
  profileSlot?: React.ReactNode;
}) {
  const t = useT();
  const { items, isLoading, markRead, markAllRead } = useNotifications(true);
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const openPanel = useOrderPanelStore((state) => state.open);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState(ALL);
  // The row being checked, so a second tap does not start the same thing twice.
  const [openingId, setOpeningId] = useState<string | null>(null);

  const chipCounts = useMemo(
    () => ({
      [ALL]: items.length,
      [UNREAD]: items.filter((item) => !item.readAt).length,
      [READ]: items.filter((item) => item.readAt).length,
    }),
    [items],
  );

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items
      .filter((item) => (filter === UNREAD ? !item.readAt : filter === READ ? Boolean(item.readAt) : true))
      .filter((item) => !query || `${item.title} ${item.body ?? ''} ${item.order?.referenceCode ?? ''}`.toLowerCase().includes(query));
  }, [items, filter, searchQuery]);

  /*
   * A row goes where it is about (owner, 2026-12-29): one with an order opens that order, and a verification
   * request opens the waiting applications, which is what its own words tell staff to do by hand. A line with
   * nowhere to go is still marked read.
   *
   * The order is asked for first (owner, 2026-12-29). A notice outlives the order it is about: an offer another
   * partner accepted is no longer this one's, and opening it left an empty chat with an empty panel beside it --
   * the "invisible drawer". The server answers who may see an order, so a refusal says plainly that it is gone
   * instead of opening nothing.
   */
  const open = async (item: AppNotification) => {
    if (!item.readAt) markRead.mutate(item.id);
    if (!item.orderId) {
      if (item.type === 'KYC') onOpenKycRequests?.();
      return;
    }
    setOpeningId(item.id);
    try {
      await ordersService.getOrderById(item.orderId);
    } catch {
      toast.info(translate('This order is not yours any more, so it cannot be opened.'));
      return;
    } finally {
      setOpeningId(null);
    }
    onOpenOrderTab?.();
    selectOrder(user.id, item.orderId);
    // The whole order beside the chat, the same panel every other list opens.
    openPanel(item.orderId, 'orderDetails');
    onOpened();
  };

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
        activeFilterChip={filter}
        onSelectFilterChip={setFilter}
        categoryNames={FILTERS}
        chipCounts={chipCounts}
        isSearchCollapsed={false}
        searchPlaceholder="Search notifications..."
        profileSlot={profileSlot}
      />

      <div className="flex items-center justify-between gap-[8px] px-[16px] pb-[6px]">
        <p className="text-[13px] font-semibold text-ink">{t('Notifications')}</p>
        {chipCounts[UNREAD] > 0 && (
          <button
            type="button"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
            className="cursor-pointer text-[12px] font-semibold text-primary disabled:text-faint"
          >
            {t('Mark all read')}
          </button>
        )}
      </div>

      <SidebarScroll>
        {isLoading && <LoadingState />}
        {!isLoading && visible.length === 0 && (
          <p className="p-[24px] text-center text-[14px] font-medium leading-relaxed text-muted">
            {items.length === 0 ? t('No notification yet.') : t('Nothing matched.')}
          </p>
        )}
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => void open(item)}
            disabled={openingId === item.id}
            // The same 4px gap as the order rows, so a selected or hovered one is plainly its own row.
            className={`mb-[4px] flex w-full cursor-pointer items-start gap-[12px] rounded-[12px] p-[10px] text-left transition-colors hover:bg-surface ${
              item.orderId && openOrderId === item.orderId ? 'bg-surface' : item.readAt ? '' : 'bg-secondary/25'
            }`}
          >
            <SupportAvatar name={item.order?.referenceCode ?? 'Supeer'} photo={null} />
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <span className="flex items-start justify-between gap-[8px]">
                <span className={`min-w-0 text-[14px] leading-snug tracking-[-0.3px] text-ink ${item.readAt ? 'font-medium' : 'font-semibold'}`}>{item.title}</span>
                {!item.readAt && <span aria-label={t('Unread')} className="mt-[6px] size-[8px] shrink-0 rounded-full bg-primary" />}
              </span>
              {item.body && <span className="text-[13px] font-medium leading-snug text-muted">{item.body}</span>}
              <span className="text-[12px] font-medium text-faint">
                {item.order?.referenceCode ? `#${item.order.referenceCode} · ` : ''}
                {shortTime(item.createdAt)}
              </span>
            </span>
          </button>
        ))}
      </SidebarScroll>
    </>
  );
}
