'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { Alert02Icon, Calendar03Icon, Home01Icon, Note01Icon, ScaleIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { Order, OrderStatus, PaymentStatus } from '@/types/order.types';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { buildOrderTabLabel, formatMessageTime, formatScheduleLine } from './order-labels';
import { OrderDetailLine } from './OrderDetailLine';
import { isUnassignedHold } from '@/lib/follow-up';
import { isNegotiating } from '@/lib/digital-order';
import { isAwaitingPayment } from '../order-list-filters';

interface OrderDetailCardProps {
  order: Order;
  onPayNow: () => void;
  onCancel: () => void;
  isCancelling: boolean;
}

/**
 * "mm.ss" since the order was placed. It ticks while the order waits and freezes at the
 * moment of acceptance (`stoppedAt`), so the client sees how long the partner took.
 */
function useWaitingTime(since: string, stoppedAt?: string | null) {
  const [now, setNow] = useState(() => Date.now());
  const isTicking = !stoppedAt;
  useEffect(() => {
    if (!isTicking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isTicking]);
  const endTime = stoppedAt ? new Date(stoppedAt).getTime() : now;
  const seconds = Math.max(0, Math.floor((endTime - new Date(since).getTime()) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}.${String(seconds % 60).padStart(2, '0')}`;
}

/* The mint order card of the Figma chat: reference, what was ordered, where and when, and what is due. */
export function OrderDetailCard({ order, onPayNow, onCancel, isCancelling }: OrderDetailCardProps) {
  const t = useT();
  const detail = order.bookingDetail;
  const isWaiting = order.orderStatus === OrderStatus.PENDING;
  const isCancelled = order.orderStatus === OrderStatus.CANCELLED;
  // What is owed is the amount due, not the payment status: a bill that grows after an order was settled (a
  // revision priced higher, an approved extra charge) owes again, and has to be payable (owner, 2026-12-29).
  const isPaid = Number(order.dueAmount) <= 0 || order.paymentStatus === PaymentStatus.REFUNDED;
  // An advance needs a partner on the job and an order that is not settled yet (the backend enforces the same).
  const canPayAdvance = order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;
  /*
   * Complete means the money is settled: an order whose status says Complete while the client still owes for
   * it reads Active here too (isAwaitingPayment), the same as in every order list.
   */
  const statusLabel = isNegotiating(order)
    ? 'Negotiating'
    : order.orderStatus === OrderStatus.COMPLETED && !isAwaitingPayment(order)
      ? 'Complete'
      : 'Active';
  const waitingTime = useWaitingTime(order.createdAt, isWaiting ? null : order.acceptedAt ?? order.updatedAt);
  const [problemLine, ...surchargeLines] = detail?.priceBreakdown ?? [];

  return (
    <article className="ml-auto w-full max-w-[420px] rounded-[16px] bg-secondary p-[14px] text-ink shadow-sm">
      <header className="flex items-center justify-between gap-[8px]">
        <span className="min-w-0 truncate text-[12px] font-medium">{buildOrderTabLabel(order)}</span>
        <div className="flex shrink-0 items-center gap-[6px]">
          {/*
            * Two boxes, each with one job (owner, 2026-12-12): the bill on the left, the button on the right. The
            * amount is the order's bill and stays whether it is paid or not, so "Paid" is never written twice.
            */}
          <span className="rounded-[8px] bg-white px-[8px] py-[4px] text-[12px] font-semibold text-ink">{formatTaka(order.totalPrice)}</span>
          {/* Pay Now until it is paid; then it reads Paid and cannot be pressed (nor on a cancelled order). */}
          <button
            type="button"
            onClick={onPayNow}
            disabled={isPaid || isCancelled || !canPayAdvance}
            title={!canPayAdvance && !isPaid && !isCancelled ? t('You can pay once a partner accepts your order') : undefined}
            className="cursor-pointer rounded-[8px] border border-chip bg-white px-[12px] py-[6px] text-[13px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-muted disabled:opacity-80"
          >
            {isPaid ? t('Paid') : t('Pay Now')}
          </button>
        </div>
      </header>

      <ul className="mt-[14px] flex flex-col gap-[10px]">
        <OrderDetailLine icon={Wrench01Icon}>{order.service?.category?.name}</OrderDetailLine>
        {problemLine && (
          <OrderDetailLine icon={Alert02Icon}>
            {problemLine.label}
            {problemLine.count > 1 ? ` × ${problemLine.count}` : ''} ({formatTaka(problemLine.amount)})
          </OrderDetailLine>
        )}
        {detail?.description && <OrderDetailLine icon={Note01Icon}>{detail.description}</OrderDetailLine>}
        {surchargeLines.map((line) => (
          <OrderDetailLine key={line.label} icon={ScaleIcon}>
            {line.label} ({formatTaka(line.amount)})
          </OrderDetailLine>
        ))}
        {detail && <OrderDetailLine icon={Home01Icon}>{detail.addressDetail}</OrderDetailLine>}
        {/* An Unassigned order (staff's, on hold) has no visit day yet: staff set it with the client. */}
        {detail && (
          <OrderDetailLine icon={Calendar03Icon}>
            {isUnassignedHold(order) ? t('The visit day is set later') : formatScheduleLine(detail)}
          </OrderDetailLine>
        )}
      </ul>

      {/* Bottom left: when the order was sent, as on the partner-assigned card. */}
      <footer className="mt-[14px] flex items-end justify-between gap-[12px]">
        <time dateTime={order.createdAt} title={new Date(order.createdAt).toLocaleString()} className="shrink-0 text-[12px] font-medium text-muted">
          {formatMessageTime(order.createdAt)}
        </time>
        {!isCancelled && (
          <div className="flex items-center gap-[12px]">
            <span className="text-[13px] font-medium">
              {isWaiting ? t('Waiting time') : t('Accepted in')}: {waitingTime}
            </span>
            {/* Once a partner has accepted, cancelling is no longer possible: the button stays but is disabled. */}
            <button
              type="button"
              onClick={onCancel}
              disabled={!isWaiting || isCancelling}
              className="cursor-pointer rounded-[10px] bg-white px-[14px] py-[8px] text-[14px] font-semibold disabled:cursor-not-allowed disabled:text-muted disabled:opacity-80"
            >
              {t(isWaiting ? 'Cancel Order' : statusLabel)}
            </button>
          </div>
        )}
      </footer>
    </article>
  );
}
