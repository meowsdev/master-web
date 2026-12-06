'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { CallIcon, HeartHandshakeIcon } from '@hugeicons/core-free-icons';
import { VerifiedMark } from '../VerifiedMark';
import { ReactNode } from 'react';
import { Order, OrderStatus } from '@/types/order.types';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { buildOrderTabLabel } from '@/components/super-app/order-chat/order-labels';
import { OrderAvatar } from './OrderAvatar';
import { OrderCreatorTag } from './OrderCreatorTag';
import { OrderCountdown } from '../order-chat/OrderCountdown';
import { ORDER_STATUS_LABEL } from './order-status';
import { isHeld, isOrderLate } from '../order-list-filters';
import { hasOpenRevision } from '../provider/provider-order-filters';
import { useOrderUnreadCount } from '@/hooks/useChatUnread';
import { scopeKey } from '@/lib/call/call-types';
import { useCallStore } from '@/store/useCallStore';

interface OrderHistoryListItemProps {
  order: Order;
  isSelected: boolean;
  onSelect: (order: Order) => void;
  /** Defaults to the customer's label (#ref | technician | provider). */
  title?: string;
  /** Defaults to the order's assignee / service picture. */
  avatar?: ReactNode;
  /** Replaces the status text, e.g. "Revision" for the provider. */
  statusOverride?: { text: string; className: string };
  /** The customer's list: no "Customer / Provider" chip, the chat list's heart-handshake icon before the service. */
  isCustomerList?: boolean;
}

/* One row of the Orders list, in the same shape as a service row: picture, title, subtitle, status. */
export function OrderHistoryListItem({ order, isSelected, onSelect, title, avatar, statusOverride, isCustomerList = false }: OrderHistoryListItemProps) {
  // A held order says so on every role's list, before any other note; then a late one (past its arrival or work deadline).
  const status = isHeld(order)
    ? { text: 'Hold', className: 'text-[#b7791f]' }
    : isOrderLate(order)
      ? { text: 'লেট', className: 'text-[#d64545]' }
      : statusOverride ?? (hasOpenRevision(order) ? { text: 'Revision', className: 'text-[#b7791f]' } : ORDER_STATUS_LABEL[order.orderStatus]);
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
      className={`mb-[4px] flex w-full cursor-pointer items-center gap-[12px] rounded-[16px] px-[12px] py-[10px] text-left transition-colors ${
        isSelected ? 'bg-surface' : 'hover:bg-surface/60'
      }`}
    >
      {avatar ?? <OrderAvatar order={order} />}

      <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <div className="flex items-center justify-between gap-[8px]">
          <span className={`truncate text-[15px] tracking-[-0.3px] text-ink ${unreadCount > 0 ? 'font-bold' : 'font-semibold'}`}>{title ?? buildOrderTabLabel(order)}</span>
          {inCall ? (
            <span className="flex shrink-0 items-center gap-[4px] rounded-full bg-primary px-[8px] py-[2px] text-[11px] font-bold text-white">
              <HugeiconsIcon icon={CallIcon} size={13} strokeWidth={2.2} className="animate-pulse" />
              চলমান কল
            </span>
          ) : (
            <span className={`flex shrink-0 items-center gap-[4px] text-[12px] font-semibold ${status.className}`}>
              {order.orderStatus === OrderStatus.COMPLETED && (
                <VerifiedMark size={18} />
              )}
              {status.text}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-[8px] text-[13px] font-medium text-muted">
          <span className="flex min-w-0 items-center gap-[6px]">
            {isCustomerList ? (
              <HugeiconsIcon icon={HeartHandshakeIcon} size={18} strokeWidth={1.7} className="shrink-0 text-muted" />
            ) : (
              <OrderCreatorTag order={order} />
            )}
            {/* A taken order's live countdown (to go, to arrive, of the work) or how late. */}
            <OrderCountdown order={order} variant="row" />
            <span className="truncate">{order.service?.category?.name ?? order.service?.name}</span>
          </span>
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
