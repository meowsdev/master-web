'use client';

import { CreditCardIcon, Invoice01Icon, Money01Icon, UserIcon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { useT } from '@/lib/i18n';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Order, isSettled } from '@/types/order.types';
import { SETTLEMENT_METHOD_LABEL } from '@/lib/payment-labels';
import { CardLine } from './CardLine';


const METHOD_LABEL = SETTLEMENT_METHOD_LABEL;

/*
 * What was paid, and how much of it was tip. The client and the partner see the same figures:
 * the bill, the tip and the total, so neither has to work them out. The client's own card is the
 * mint bubble on the right; the partner's is the white incoming card on the left.
 */
export function PaymentSummaryCard({ order, viewer }: { order: Order; viewer: 'CLIENT' | 'PARTNER' | 'ADMIN' }) {
  const t = useT();

  if (!isSettled(order)) return null;

  const billAmount = Number(order.serviceAmountPaid ?? 0);
  const tipAmount = Number(order.tipAmount ?? 0);
  // The advance was paid earlier, so the last payment is the bill minus it, plus any tip.
  const advanceAmount = (order.advancePayments ?? []).reduce((sum, advance) => sum + Number(advance.amount), 0);
  const totalPaid = billAmount - advanceAmount + tipAmount;
  const isMine = viewer === 'CLIENT';
  // Cash goes to the partner, so the platform's share becomes their due. Online money reaches the platform first.
  const companyShare = Number(order.adminCommission);
  const partnerOwesCompany = viewer !== 'CLIENT' && order.paymentMode === 'CASH' && companyShare > 0;

  return (
    <article className={`w-full max-w-[460px] rounded-[16px] p-[16px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white shadow-sm'}`}>
      <h3 className="text-[14px] font-semibold">{t(isMine ? 'The service is complete!' : 'The client’s payment is complete')}</h3>

      <ul className="mt-[14px] flex flex-col gap-[12px]">
        <CardLine icon={Invoice01Icon}>{t('Service and parts')}: {formatTaka(billAmount)}</CardLine>
        {advanceAmount > 0 && <CardLine icon={Wallet01Icon}>{t('Advance (already paid)')}: −{formatTaka(advanceAmount)}</CardLine>}
        <CardLine icon={UserIcon}>{t('Tip')}: {tipAmount > 0 ? formatTaka(tipAmount) : t('none')}</CardLine>
        <CardLine icon={Wallet01Icon}>{advanceAmount > 0 ? t('Final payment') : t('Total payment')}: {formatTaka(totalPaid)}</CardLine>
        <CardLine icon={CreditCardIcon}>{t('Paid by')}: {t((order.paymentMode && METHOD_LABEL[order.paymentMode]) || order.paymentMode || '')}</CardLine>
        {partnerOwesCompany && <CardLine icon={Money01Icon}>{viewer === 'ADMIN' ? t('Owed to the company (the partner’s due)') : t('To pay the company')}: {formatTaka(companyShare)}</CardLine>}
      </ul>

      {partnerOwesCompany && viewer === 'PARTNER' && (
        <p className="mt-[10px] text-[12px] font-medium text-muted">{t('You took the cash, so this amount was added to your profile’s due. Pay the company with Pay Now.')}</p>
      )}

      <footer className="mt-[16px] flex justify-end">
        <span className={`rounded-[10px] px-[16px] py-[8px] text-[15px] font-semibold text-muted ${isMine ? 'bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]' : 'bg-surface'}`}>
          {isMine ? t('Paid') : t('Received')}- {formatTaka(totalPaid)}
        </span>
      </footer>
    </article>
  );
}
