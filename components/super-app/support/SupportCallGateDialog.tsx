'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { Order, OrderStatus } from '@/types/order.types';
import { CanvasDialog } from '../CanvasDialog';
import { matchesOrderListFilter } from '../order-list-filters';
import { useT } from '@/lib/i18n';

/**
 * A running order: one whose chat is open, so its people (and support) can talk and call inside it. The server's
 * `isChatOpen` decides when it is sent; otherwise the same rule as the backend (accepted / in progress, or completed
 * with an open revision).
 */
export function isRunningOrder(order: Order): boolean {
  if (typeof order.isChatOpen === 'boolean') return order.isChatOpen;
  if (order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS) return true;
  return (
    order.orderStatus === OrderStatus.COMPLETED &&
    (order.revisions ?? []).some((revision) => revision.revisionStatus === 'REQUESTED' || revision.revisionStatus === 'ACCEPTED')
  );
}

/**
 * Which chip of the order list shows these running orders: Active first, else Revision or Hold (a running order sits
 * under one of them), so "yes" never lands on an empty list.
 */
export function runningOrdersChip(orders: Order[]): string {
  return ['Active', 'Revision', 'Hold'].find((chip) => orders.some((order) => matchesOrderListFilter(order, chip))) ?? 'All';
}

/*
 * Before a client, partner or specialist calls Support while they have a running order: is it about the order?
 * Yes: the popup closes and their running orders open, to message or call inside the order. No: Support is called.
 * With no running order this never shows and the call goes straight through.
 */
export function SupportCallGateDialog({ onYes, onNo, onClose }: { onYes: () => void; onNo: () => void; onClose: () => void }) {
  const t = useT();
  return (
    <CanvasDialog label={t('Call support')}>
      <div role="dialog" aria-modal="true" aria-label={t('Call support')} className="relative w-full max-w-[320px] rounded-[16px] bg-white p-[20px] text-center text-ink shadow-xl">
        <button type="button" onClick={onClose} aria-label={t('Close')} className="absolute right-[12px] top-[12px] cursor-pointer text-muted hover:text-ink">
          <HugeiconsIcon icon={Cancel01Icon} size={20} />
        </button>
        <h3 className="px-[20px] text-[16px] font-semibold">{t('Do you want to talk about an order?')}</h3>
        <div className="mt-[16px] flex gap-[8px]">
          <button type="button" onClick={onNo} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink">
            No
          </button>
          <button type="button" onClick={onYes} autoFocus className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90">
            {t('Yes')}
          </button>
        </div>
      </div>
    </CanvasDialog>
  );
}
