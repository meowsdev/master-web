'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { autoApproveText, paidText } from './CloseQuestions';
import { HugeiconsIcon } from '@hugeicons/react';
import { Clock01Icon } from '@hugeicons/core-free-icons';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { Order, OrderStatus } from '@/types/order.types';
import { roleLabelsFor } from '@/lib/role-labels';
import { useT } from '@/lib/i18n';

const ROLE_LABEL = roleLabelsFor('PARTNER', 'SPECIALIST', 'CLIENT');

const barButtonClass = 'h-[34px] shrink-0 cursor-pointer rounded-[10px] px-[14px] text-[13px] font-semibold disabled:cursor-not-allowed';

/*
 * Under the order header while a Hold, Cancel or cash Work Complete waits for staff: what was asked and why. The
 * order runs as before until then. An admin (canAnswer) opens the review panel (StatusRequestReviewPanel) and
 * answers there, after seeing the payment, the commission and the costs.
 * `isOwnRequest`: the client waiting on the cancel they asked for themselves (owner, 2026-12-10); a request
 * somebody else made is still not shown to them.
 */
export function OrderStatusRequestBar({ order, canAnswer = false, isOwnRequest = false }: { order: Order; canAnswer?: boolean; isOwnRequest?: boolean }) {
  const t = useT();
  const openPanel = useOrderPanelStore((state) => state.open);
  const request = order.statusRequests?.[0];

  if (!request) return null;
  if (isOwnRequest && request.requestedByRole !== 'CLIENT') return null;
  const isCompletion = request.toStatus === OrderStatus.COMPLETED;
  const asked = isCompletion ? 'Work Complete' : request.onHold ? t('Hold') : t('Cancel');
  const who = request.requestedByName || t(ROLE_LABEL[request.requestedByRole] ?? '') || t('Partner');
  const tip = Number(request.tipAmount ?? 0);
  // Work Complete: the bill and tip as sent; Hold / Cancel: whether the client paid.
  const paid = isCompletion
    ? `${t('Bill')} ${formatTaka(Number(request.billAmount ?? 0))}${tip > 0 ? ` · ${t('tip')} ${formatTaka(tip)}` : ''}`
    : paidText(request.clientPaid, request.clientPaidAmount);

  return (
    <div className="flex shrink-0 items-center justify-between gap-[12px] border-b border-line bg-[#fff4e5] px-[16px] py-[10px]">
      <p className="flex min-w-0 items-start gap-[6px] text-[13px] font-medium text-[#b7791f]">
        <HugeiconsIcon icon={Clock01Icon} size={18} strokeWidth={1.8} className="mt-[1px] shrink-0" />
        <span className="min-w-0">
          <span className="font-semibold">
            {isOwnRequest ? `${t('You asked to')} ${asked} ${t('the order')}` : `${who} (${t(ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole)}) ${t('wants to')} ${asked}`}
          </span>
          {` · ${request.reason}`}
          {paid && <span className="block text-[12px] font-semibold">{paid}</span>}
          {request.expenseItems && request.expenseItems.length > 0 && (
            <span className="block text-[12px]">
              {t('Costs')}: {formatTaka(request.expenseItems.reduce((sum, item) => sum + Number(item.amount), 0))} ({request.expenseItems.length} {t('items')})
            </span>
          )}
          {!canAnswer && (
            <span className="block text-[12px]">
              {isOwnRequest ? t('Waiting for our team’s approval; until then the order runs as before.') : t('Waiting for an admin’s approval; until then the order runs as before.')}
            </span>
          )}
          {/* A client's request is never auto-approved: staff always decide it. */}
          {order.partner?.autoApproveRequests && request.requestedByRole !== 'CLIENT' && <span className="block text-[12px]">{autoApproveText(request.createdAt)}</span>}
        </span>
      </p>
      {/* Nothing is approved from here: the panel shows everything first, and the answer is given there. */}
      {canAnswer && (
        <button type="button" onClick={() => openPanel(order.id, 'statusRequestReview')} className={`${barButtonClass} bg-primary text-white hover:bg-primary/90`}>
          {t('Review')}
        </button>
      )}
    </div>
  );
}
