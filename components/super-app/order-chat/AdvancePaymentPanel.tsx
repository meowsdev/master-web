'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { Wallet01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Order } from '@/types/order.types';
import { PaymentMethods } from '../payment/PaymentMethods';

const QUICK_AMOUNTS = [500, 1000, 2000];

/*
 * Pay Now: the client pays part of the bill early (before the work starts, or in the middle of it) with an
 * amount of their own. The final payment is only what is left, because the due drops by this amount.
 * The money is sent to the company's bKash by hand (owner, 2026-12-11) and the due drops once the office checks it.
 * The backend checks the amount against the due; the limit here is only to save a pointless request.
 */
export function AdvancePaymentPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  const [amountText, setAmountText] = useState('');

  const dueAmount = Number(order.dueAmount);
  const paidSoFar = (order.advancePayments ?? []).reduce((sum, payment) => sum + Number(payment.amount), 0);
  const amount = Number(amountText) || 0;
  const isAmountValid = amount >= 1 && amount <= dueAmount;

  return (
    <SidePanelShell title={t('Pay in advance')} onClose={onClose}>
      <div className="rounded-[12px] border border-line bg-surface p-[14px]">
        <div className="flex justify-between text-[13px] font-medium text-muted"><span>{t('Total bill')}</span><span>{formatTaka(order.totalPrice)}</span></div>
        <div className="mt-[6px] flex justify-between text-[13px] font-medium text-muted"><span>{t('Already paid in advance')}</span><span>{formatTaka(paidSoFar)}</span></div>
        <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink"><span>{t('Due now')}</span><span>{formatTaka(dueAmount)}</span></div>
      </div>

      <OrderField icon={Wallet01Icon}>
        <input
          inputMode="numeric"
          value={amountText}
          onChange={(event) => setAmountText(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7))}
          placeholder={t('How much do you want to pay? (৳)')}
          className={fieldControlClass}
        />
      </OrderField>
      {amount > dueAmount && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">{t('The amount cannot be more than')} {formatTaka(dueAmount)}.</p>}

      <div className="mt-[14px] flex flex-wrap gap-[8px]">
        {QUICK_AMOUNTS.filter((quick) => quick < dueAmount).map((quick) => (
          <button key={quick} type="button" onClick={() => setAmountText(String(quick))} className="cursor-pointer rounded-[8px] bg-secondary px-[12px] py-[6px] text-[13px] font-semibold text-ink">
            {formatTaka(quick)}
          </button>
        ))}
        <button type="button" onClick={() => setAmountText(String(Math.floor(dueAmount)))} className="cursor-pointer rounded-[8px] bg-secondary px-[12px] py-[6px] text-[13px] font-semibold text-ink">
          {t('Full due')}
        </button>
      </div>

      <p className="mt-[24px] text-[14px] font-semibold text-ink">{t('Pay with')}</p>
      {isAmountValid ? (
        <div className="mt-[10px]">
          <PaymentMethods purpose="ORDER_ADVANCE" orderId={order.id} amount={amount} onDone={onClose} />
        </div>
      ) : (
        <p className="mt-[10px] text-[12px] font-medium text-muted">{t('Write how much you will pay, then you see where to send it on bKash.')}</p>
      )}

      <p className="mt-[16px] text-[12px] font-medium text-muted">{t('The final payment will ask only for what is left after this advance.')}</p>
    </SidePanelShell>
  );
}
