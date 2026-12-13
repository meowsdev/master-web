'use client';

import { useServiceAreaLabel } from '@/hooks/useServiceAreaLabel';
import { Alert02Icon, Calendar03Icon, CreditCardIcon, Call02Icon, Home01Icon, Note01Icon, Store01Icon, ScaleIcon, UserIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { ReactNode } from 'react';
import { Order } from '@/types/order.types';
import { formatMessageTime, formatScheduleDate } from '../order-chat/order-labels';
import { OrderDetailLine } from '../order-chat/OrderDetailLine';
import { ORDER_STATUS_LABEL } from '../order-history/order-status';
import { isDeliveredAwaitingAccept } from '@/lib/digital-order';
import { providerOrderTitle } from './provider-order-filters';
import { effectiveOrderStatus, heldStatusLabel } from '../order-list-filters';
import { formatFollowUpAt, isUnassignedHold } from '@/lib/follow-up';
import { CopyButton, PhoneCopyButton, isWholePhoneNumber } from '@/components/ui/CopyButton';

interface ProviderOrderInfoCardProps {
  order: Order;
  /** What the provider can do next; lives on the card so every step happens in one place. */
  actions?: ReactNode;
  /** Admin view: also name the provider and technician and show phone numbers (the backend sends numbers to staff only). */
  showParties?: boolean;
}

/*
 * Everything the provider needs to know about the job: who, what, where, when and the money. A verified customer's
 * phone number is never shown and the backend does not send it either; an unverified customer's comes through as
 * `customerPhoneForWorker` (owner, 2026-12-10), because they cannot be reached in the app.
 */
/**
 * A number on the card: a tel: link when the whole number is there, and a copy button beside it. A masked number
 * ("017****4585") is neither callable nor copyable (owner, 2026-12-10).
 * `nameOnly`: the line already prints the number ("Customer: 017..."), so only the copy button is added.
 */
function CallablePhone({ number, nameOnly = false }: { number: string; nameOnly?: boolean }) {
  if (!isWholePhoneNumber(number)) return null;
  return (
    <>
      {!nameOnly && (
        <a href={`tel:${number}`} className="font-semibold text-primary hover:underline">
          {number}
        </a>
      )}
      <PhoneCopyButton number={number} />
    </>
  );
}

export function ProviderOrderInfoCard({ order, actions, showParties = false }: ProviderOrderInfoCardProps) {
  const detail = order.bookingDetail;
  const customer = order.customer?.user;
  // A held order (an Unassigned one too) reads Hold, like its row, not the Pending underneath.
  const status =
    heldStatusLabel(order) ??
    (isDeliveredAwaitingAccept(order) ? { text: 'Delivered', className: 'text-brand-blue' } : ORDER_STATUS_LABEL[effectiveOrderStatus(order)]);
  // Staff's Unassigned order on hold: no provider and no visit day yet (chosen when it is sent on).
  const isUnassigned = isUnassignedHold(order);
  const [problemLine, ...surchargeLines] = detail?.priceBreakdown ?? [];
  const areaLabel = useServiceAreaLabel(detail?.districtId, detail?.upazilaId);

  return (
    <article className="w-full max-w-[460px] rounded-[16px] bg-white p-[14px] text-ink shadow-sm">
      <header className="flex items-center justify-between gap-[8px]">
        <span className="flex min-w-0 items-center gap-[2px] text-[12px] font-medium">
          <span className="truncate">{providerOrderTitle(order)}</span>
          <CopyButton value={order.referenceCode} label="অর্ডার নম্বর কপি করুন" size={13} />
        </span>
        <span className={`shrink-0 rounded-[8px] bg-surface px-[8px] py-[4px] text-[12px] font-semibold ${status.className}`}>{status.text}</span>
      </header>

      <ul className="mt-[14px] flex flex-col gap-[10px]">
        <OrderDetailLine icon={UserIcon}>{customer?.name ?? (customer?.username ? `@${customer.username}` : customer?.maskedPhone) ?? 'Customer'}</OrderDetailLine>
        {showParties && customer?.mobileNumber && (
          <OrderDetailLine icon={Call02Icon}>
            Customer: {customer.mobileNumber}
            <CallablePhone number={customer.mobileNumber} nameOnly />
          </OrderDetailLine>
        )}
        {/* Not staff (they have the line above): the number of a customer who never verified theirs by OTP. */}
        {!showParties && order.customerPhoneForWorker && (
          <OrderDetailLine icon={Call02Icon}>
            <CallablePhone number={order.customerPhoneForWorker} />
            <span className="ml-[6px] text-[12px] font-medium text-muted">(কাস্টমার OTP ভেরিফাই করেননি)</span>
          </OrderDetailLine>
        )}
        {/* Until a provider accepts, the provider on the order is only a stand-in, so nobody is named. */}
        {showParties && !order.isAccepted && <OrderDetailLine icon={Store01Icon}>{isUnassigned ? 'Provider: Unassigned, no provider yet' : 'Provider: waiting for a provider to accept'}</OrderDetailLine>}
        {showParties && order.isAccepted && (
          <OrderDetailLine icon={Store01Icon}>
            Provider: {order.provider?.companyName || order.provider?.user?.name || '—'}
            {order.provider?.user?.username ? ` (@${order.provider.user.username})` : ''}
          </OrderDetailLine>
        )}
        {showParties && order.isAccepted && order.provider?.user?.mobileNumber && (
          <OrderDetailLine icon={Call02Icon}>
            Provider: {order.provider.user.mobileNumber}
            <CallablePhone number={order.provider.user.mobileNumber} nameOnly />
          </OrderDetailLine>
        )}
        {showParties && order.isAccepted && order.technician?.user && <OrderDetailLine icon={UserIcon}>Technician: {order.technician.user.name ?? order.technician.user.username}</OrderDetailLine>}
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
        {detail && <OrderDetailLine icon={Home01Icon}>{areaLabel ? `${areaLabel} · ${detail.addressDetail}` : detail.addressDetail}</OrderDetailLine>}
        {detail && !isUnassigned && (
          <OrderDetailLine icon={Calendar03Icon}>
            {formatScheduleDate(detail.scheduledDate)} | {detail.timeSlot}
          </OrderDetailLine>
        )}
        {isUnassigned && (
          <OrderDetailLine icon={Calendar03Icon}>
            ভিজিটের দিন এখনো ঠিক হয়নি{showParties && order.followUpAt ? ` · ফলো-আপ: ${formatFollowUpAt(order.followUpAt)}` : ''}
          </OrderDetailLine>
        )}
        <OrderDetailLine icon={CreditCardIcon}>
          Total {formatTaka(order.totalPrice)} · Due {formatTaka(order.dueAmount)} · {order.paymentStatus}
        </OrderDetailLine>
      </ul>

      {/* Bottom left: when the order was sent, as on the provider-assigned card; the job buttons on the right. */}
      <footer className="mt-[14px] flex items-end justify-between gap-[12px]">
        <time dateTime={order.createdAt} title={new Date(order.createdAt).toLocaleString()} className="shrink-0 text-[12px] font-medium text-muted">
          {formatMessageTime(order.createdAt)}
        </time>
        {actions && <div className="min-w-0">{actions}</div>}
      </footer>
    </article>
  );
}
