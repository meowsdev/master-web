'use client';

import { CreditCardIcon, Invoice01Icon, Money01Icon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { useT } from '@/lib/i18n';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Order } from '@/types/order.types';
import { paymentMethodLabelsFor } from '@/lib/payment-labels';
import { CardLine } from './CardLine';


const METHOD_LABEL = paymentMethodLabelsFor('BKASH', 'NAGAD', 'CARD');
const formatTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');

/*
 * Receipt of one advance payment: what was paid now, the bill, what has been paid so far and what is left.
 * The client and the partner see the same figures. The bill and the remainder come from the moment of
 * payment, so an extra charge added later does not rewrite an old receipt.
 */
export function AdvancePaymentCard({ order, index, viewer }: { order: Order; index: number; viewer: 'CLIENT' | 'PARTNER' }) {
  const t = useT();
  const payment = order.advancePayments?.[index];
  if (!payment) return null;

  const paidNow = Number(payment.amount);
  // Receipts made before the snapshot fields existed are rebuilt from the payments up to this one.
  const paidThroughThis = (order.advancePayments ?? []).slice(0, index + 1).reduce((sum, advance) => sum + Number(advance.amount), 0);
  const billAtPayment = payment.totalAtPayment != null ? Number(payment.totalAtPayment) : Number(order.totalPrice);
  const dueAfter = payment.dueAfter != null ? Number(payment.dueAfter) : billAtPayment - paidThroughThis;
  const paidSoFar = billAtPayment - dueAfter;
  const isMine = viewer === 'CLIENT';

  return (
    <article className={`w-full max-w-[460px] rounded-[16px] p-[16px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white shadow-sm'}`}>
      <h3 className="text-[14px] font-semibold">{t(isMine ? 'Advance payment complete' : 'The client paid an advance')}</h3>

      <ul className="mt-[14px] flex flex-col gap-[12px]">
        <CardLine icon={Money01Icon}>{t('This payment')}: {formatTaka(paidNow)}</CardLine>
        <CardLine icon={CreditCardIcon}>{t('Paid by')}: {t('online')} ({t(METHOD_LABEL[payment.method] ?? payment.method)})</CardLine>
        <CardLine icon={Invoice01Icon}>{t('Total bill')}: {formatTaka(billAtPayment)}</CardLine>
        <CardLine icon={Wallet01Icon}>{t('Paid so far')}: {formatTaka(paidSoFar)}</CardLine>
      </ul>

      <footer className="mt-[16px] flex items-end justify-between">
        <time className="text-[12px] font-medium text-muted">{formatTime(payment.createdAt)}</time>
        <span className={`rounded-[10px] px-[16px] py-[8px] text-[15px] font-semibold text-muted ${isMine ? 'bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]' : 'bg-surface'}`}>
          {t('Due')}: {formatTaka(dueAfter)}
        </span>
      </footer>
    </article>
  );
}
