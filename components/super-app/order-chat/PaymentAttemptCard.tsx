import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Alert02Icon, Clock01Icon, CreditCardIcon, Money01Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Order } from '@/types/order.types';

/*
 * An online payment that did not go through, kept in the chat as history (owner, 2026-12-17): the client, the
 * partner and the office all see that a payment was tried, so a later successful one reads as the second try.
 * A payment that DID go through is not here: it has its own receipt (AdvancePaymentCard).
 */

const LOOKS: Record<string, { title: string; note: string; tone: string; iconClass: string; icon: IconSvgElement }> = {
  FAILED: {
    title: 'Online payment failed',
    note: 'Nothing was taken. It can be paid again, or on bKash instead.',
    tone: 'bg-[#fdecec]',
    iconClass: 'text-[#d64545]',
    icon: Alert02Icon,
  },
  CANCELLED: {
    title: 'Online payment cancelled',
    note: 'Nothing was taken. It can be paid whenever the client is ready.',
    tone: 'bg-[#fff4e5]',
    iconClass: 'text-[#b7791f]',
    icon: Alert02Icon,
  },
  INITIATED: {
    title: 'Online payment not finished',
    note: 'The payment page was opened but never finished. Nothing was taken.',
    tone: 'bg-[#fff4e5]',
    iconClass: 'text-[#b7791f]',
    icon: Clock01Icon,
  },
};

const formatTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');

function Line({ icon, children }: { icon: IconSvgElement; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-[10px] text-[14px] font-semibold text-ink">
      <HugeiconsIcon icon={icon} size={18} className="shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  );
}

export function PaymentAttemptCard({ order, index }: { order: Order; index: number }) {
  const attempt = order.gatewayPayments?.[index];
  if (!attempt) return null;
  const look = LOOKS[attempt.status] ?? LOOKS.FAILED;

  return (
    <article className={`w-full max-w-[460px] rounded-[16px] p-[16px] text-ink ${look.tone}`}>
      <h3 className="flex items-center gap-[8px] text-[14px] font-semibold">
        <HugeiconsIcon icon={look.icon} size={18} strokeWidth={1.8} className={`shrink-0 ${look.iconClass}`} />
        {look.title}
      </h3>

      <ul className="mt-[14px] flex flex-col gap-[12px]">
        <Line icon={Money01Icon}>Amount: {formatTaka(Number(attempt.amount))}</Line>
        <Line icon={CreditCardIcon}>Paid by: online (SSLCommerz)</Line>
      </ul>

      <p className="mt-[12px] text-[12px] font-medium leading-relaxed text-muted">
        {attempt.failReason ? attempt.failReason : look.note}
      </p>

      <footer className="mt-[14px] flex items-end justify-between gap-[10px]">
        <time className="text-[12px] font-medium text-muted">{formatTime(attempt.createdAt)}</time>
        <span className="text-[11px] font-medium text-muted [overflow-wrap:anywhere]">Ref: {attempt.tranId}</span>
      </footer>
    </article>
  );
}
