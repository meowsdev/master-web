'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { SupportAvatar } from '../support/SupportAvatar';
import { CallIcon, HeartHandshakeIcon } from '@hugeicons/core-free-icons';
import { VerifiedMark } from '../VerifiedMark';
import { ReactNode } from 'react';
import { Order, OrderStatus } from '@/types/order.types';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { buildOrderTabLabel } from '@/components/super-app/order-chat/order-labels';
import { OrderAvatar } from './OrderAvatar';
import { OrderCountdown } from '../order-chat/OrderCountdown';
import { FollowUpCountdown } from '../order-chat/FollowUpCountdown';
import { ORDER_STATUS_LABEL } from './order-status';
import { isDeliveredAwaitingAccept } from '@/lib/digital-order';
import { effectiveOrderStatus, heldStatusLabel, isOrderLate } from '../order-list-filters';
import { hasOpenRevision } from '../partner/partner-order-filters';
import { useOrderUnreadCount } from '@/hooks/useChatUnread';
import { scopeKey } from '@/lib/call/call-types';
import { useCallStore } from '@/store/useCallStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useT } from '@/lib/i18n';

interface OrderHistoryListItemProps {
  order: Order;
  isSelected: boolean;
  onSelect: (order: Order) => void;
  /** Defaults to the client's label (#ref | specialist | partner). */
  title?: string;
  /** Defaults to the order's assignee / service picture. */
  avatar?: ReactNode;
  /** Replaces the status text, e.g. "Revision" for the partner. */
  statusOverride?: { text: string; className: string };
  /** Kept for callers; every list now shows the heart-handshake icon before the service (no creator chip). */
  isClientList?: boolean;
  /**
   * Staff lists (anyone but the client, partner and specialist): the line under the title is the service and the
   * counselor looking after the order (null: none yet), instead of the icon and countdown the order's own people see.
   */
  isStaffList?: boolean;
  /** Staff's list only: the order's counselor, shown as their picture alone (their name is its tooltip). */
  staffCounselor?: { id: string; name: string; photo: string | null } | null;
}

/* One row of the Orders list, in the same shape as a service row: picture, title, subtitle, status. */
export function OrderHistoryListItem({ order, isSelected, onSelect, title, avatar, statusOverride, isStaffList = false, staffCounselor = null }: OrderHistoryListItemProps) {
  const t = useT();
  // A held order says so on every role's list, before any other note; then a late one (past its arrival or work deadline).
  const status = heldStatusLabel(order)
    ?? (isOrderLate(order)
      ? { text: 'Late', className: 'text-[#d64545]' }
      : statusOverride
        ?? (hasOpenRevision(order)
          ? { text: 'Revision', className: 'text-[#b7791f]' }
          // Digital work handed over, waiting for the client to accept it (lib/digital-order.ts).
          : isDeliveredAwaitingAccept(order)
            ? { text: 'Delivered', className: 'text-brand-blue' }
            // Complete with money still owed reads Active here too (effectiveOrderStatus).
            : ORDER_STATUS_LABEL[effectiveOrderStatus(order)]));
  // Messages in this order's chat I have not read: a red-gradient count, like WhatsApp's green one.
  const unreadCount = useOrderUnreadCount(order.id);
  // A call runs in this order's chat right now (kept live by useCallSignals): the card says so instead of its status,
  // so whoever missed the ring (or staff, who never ring) can open the order and join from its "Join" bar.
  const inCall = useCallStore((state) => (state.scopeCalls[scopeKey('ORDER', order.id)]?.participants.length ?? 0) > 0);

  return (
    <button
      type="button"
      onClick={() => onSelect(order)}
      aria-current={isSelected ? 'true' : undefined}
      className={`mb-[4px] flex w-full cursor-pointer items-center gap-[12px] rounded-[16px] px-[12px] py-[14px] text-left transition-colors ${
        isSelected ? 'bg-surface' : 'hover:bg-surface/60'
      }`}
    >
      {avatar ?? <OrderAvatar order={order} />}

      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <div className="flex items-center justify-between gap-[8px]">
          <span className={`truncate text-[15px] tracking-[-0.3px] text-ink ${unreadCount > 0 ? 'font-bold' : 'font-semibold'}`}>{title ?? buildOrderTabLabel(order)}</span>
          {inCall ? (
            <span className="flex shrink-0 items-center gap-[4px] rounded-full bg-primary px-[8px] py-[2px] text-[11px] font-bold text-white">
              <HugeiconsIcon icon={CallIcon} size={13} strokeWidth={2.2} className="animate-pulse" />
              {t('Call in progress')}
            </span>
          ) : (
            <span className={`flex shrink-0 items-center gap-[4px] text-[12px] font-semibold ${status.className}`}>
              {effectiveOrderStatus(order) === OrderStatus.COMPLETED && (
                <VerifiedMark size={18} />
              )}
              {status.text}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-[8px] text-[13px] font-medium text-muted">
          {isStaffList ? (
            <span className="flex min-w-0 items-center gap-[6px]">
              <HugeiconsIcon icon={HeartHandshakeIcon} size={18} strokeWidth={1.7} className="shrink-0 text-muted" />
              <span className="truncate">{order.service?.category?.name ?? order.service?.name}</span>
              {/* Always the same order on every staff row (owner, 2026-12-11): the service, then the counselor's
                  picture (hover shows the name, a tap opens their profile in the right panel), then the timers. */}
              {staffCounselor && (
                <span
                  role="button"
                  tabIndex={0}
                  title={`Counselor: ${staffCounselor.name}`}
                  aria-label={`Counselor ${staffCounselor.name}'s profile`}
                  onClick={(event) => {
                    event.stopPropagation();
                    useOrderPanelStore.getState().open(staffCounselor.id, 'userProfile');
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    event.stopPropagation();
                    useOrderPanelStore.getState().open(staffCounselor.id, 'userProfile');
                  }}
                  className="flex shrink-0 cursor-pointer items-center"
                >
                  <SupportAvatar name={staffCounselor.name} photo={staffCounselor.photo} sizeClass="size-[18px] text-[10px]!" />
                </span>
              )}
              {/* The live countdown, the same one every other role sees: time to go, to arrive, of the work, or how
                  late. The order's people are no longer shown here: they are inside the order. */}
              <OrderCountdown order={order} variant="row" />
              {/* An Unassigned order's follow-up with the client, on its day only. */}
              <FollowUpCountdown order={order} variant="row" />
            </span>
          ) : (
          <span className="flex min-w-0 items-center gap-[6px]">
            {/* Every role's row reads the same (owner, 2026-12-07): the heart-handshake icon, the service, then the
                live countdown (to go, to arrive, of the work) or how late. Who created the order is not shown here for
                now; it stays in the order's details panel. */}
            <HugeiconsIcon icon={HeartHandshakeIcon} size={18} strokeWidth={1.7} className="shrink-0 text-muted" />
            <span className="truncate">{order.service?.category?.name ?? order.service?.name}</span>
            <OrderCountdown order={order} variant="row" />
          </span>
          )}
          <span className="flex shrink-0 items-center gap-[6px]">
            {formatTaka(order.totalPrice)}
            {unreadCount > 0 && (
              <span aria-label={`${unreadCount} unread messages`} className="btn-warm flex h-[20px] min-w-[20px] items-center justify-center rounded-full px-[6px] text-[11px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </span>
        </div>
      </div>
    </button>
  );
}
