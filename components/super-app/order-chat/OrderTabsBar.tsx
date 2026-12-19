'use client';

import { Order } from '@/types/order.types';
import { buildOrderTabLabel } from './order-labels';
import { useChatUnread } from '@/hooks/useChatUnread';
import { useT } from '@/lib/i18n';

/** The id the Services tab stands for in the tab selection (order tabs use the order id). */
export const SERVICES_TAB = 'services';

interface OrderTabsBarProps {
  orders: Order[];
  /** SERVICES_TAB or an order id. */
  selectedTab: string;
  onSelect: (tab: string) => void;
}

const tabClass = (isSelected: boolean) =>
  `h-[32px] shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-[12px] text-[12px] font-medium transition-colors ${
    isSelected ? 'border-secondary bg-secondary text-ink' : 'border-line bg-white text-muted hover:bg-surface'
  }`;

/*
 * Tab row of a main service's chat: the fixed "Services" tab (its sub-service cards), then one pill per running
 * order, oldest first so tabs keep their place. Several orders can run at once, each with its own chat.
 */
export function OrderTabsBar({ orders, selectedTab, onSelect }: OrderTabsBarProps) {
  // An order tab with messages I have not read shows their count in the red gradient.
  const t = useT();
  const unread = useChatUnread().orders;
  return (
    <nav aria-label={t('Chat tabs')} className="no-scrollbar flex shrink-0 items-center gap-[8px] overflow-x-auto border-b border-line bg-white px-[12px] py-[8px]">
      <button type="button" onClick={() => onSelect(SERVICES_TAB)} aria-current={selectedTab === SERVICES_TAB ? 'page' : undefined} className={tabClass(selectedTab === SERVICES_TAB)}>
        {t('Services')}
      </button>
      {orders.map((order) => (
        <button
          key={order.id}
          type="button"
          onClick={() => onSelect(order.id)}
          aria-current={selectedTab === order.id ? 'page' : undefined}
          className={tabClass(selectedTab === order.id)}
        >
          {order.isPricePending && <span className="mr-[6px] inline-block size-[6px] rounded-full bg-amber-500 align-middle" aria-label={t('Waiting for price')} />}
          {buildOrderTabLabel(order)}
          {(unread[order.id]?.count ?? 0) > 0 && (
            <span aria-label={`${unread[order.id].count} ${t('unread messages')}`} className="btn-warm ml-[6px] inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-[5px] align-middle text-[10px] font-bold text-white">
              {unread[order.id].count > 99 ? '99+' : unread[order.id].count}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
