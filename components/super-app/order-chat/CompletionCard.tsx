'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon } from '@hugeicons/react';
import { CreditCardIcon, Invoice01Icon, UserIcon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Order, isSettled } from '@/types/order.types';
import { PaymentMethods } from '../payment/PaymentMethods';
import { PaymentSummaryCard } from './PaymentSummaryCard';
import { useSettleWithNothingDue } from '@/hooks/useOrderPayment';
import { CardLine } from './CardLine';

const TIP_PRESETS = [50, 100];
/** Same limit the backend enforces (MAX_TIP_AMOUNT). */
const MAX_TIP = 5000;


/*
 * "Service completed" card, shown once the partner finishes.
 * - Cash: nothing to do, the order is already completed (disabled "Accepted & Completed").
 * - Online, unpaid: tip chips, then Accept & Pay -> the bKash send money card (owner, 2026-12-11): send the money
 *   to the company's bKash number and give the TrxID and screenshot. The office checks it and the order completes.
 * - Online, paid: payment success and a disabled "Paid" button.
 */
export function CompletionCard({ order }: { order: Order }) {
  // The chip and the typed amount are kept apart. Deriving the box from the total made "500" -> backspace
  // -> "50" match the ৳50 chip and blank the whole box.
  const t = useT();
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [customTip, setCustomTip] = useState('');
  const tipAmount = customTip ? Number(customTip) : (selectedPreset ?? 0);
  const [isPaying, setIsPaying] = useState(false);
  const settle = useSettleWithNothingDue(order.id);

  if (!isSettled(order)) return null;

  const isAwaitingPayment = order.paymentMode === 'ONLINE' && order.confirmationStatus === 'PENDING';
  const payableAmount = Number(order.dueAmount) + tipAmount;
  /*
   * The bill is already settled and no tip was added, so there is nothing to send: a bKash send money is at
   * least ৳1. The button confirms instead of opening a form the client could never finish.
   */
  const hasNothingToPay = payableAmount <= 0;
  // Early payments are already off the due; the card shows them so the client sees why the amount is smaller.
  const advanceTotal = (order.advancePayments ?? []).reduce((sum, advance) => sum + Number(advance.amount), 0);

  // Settled (cash or online): the same bill / tip / total card the partner sees.
  if (!isAwaitingPayment) return <PaymentSummaryCard order={order} viewer="CLIENT" />;

  return (
    // Unpaid: a card asking the client to act.
    <article className="w-full max-w-[460px] self-center rounded-[16px] bg-gradient-to-b from-white to-secondary p-[16px] text-ink shadow-sm">
      <h3 className="text-[14px] font-semibold">{t('The service is complete!')}</h3>

      <ul className="mt-[14px] flex flex-col gap-[12px]">
        <CardLine icon={Invoice01Icon}>{t('Bill summary: service and parts')}: {formatTaka(order.totalPrice)}</CardLine>
        {advanceTotal > 0 && <CardLine icon={Wallet01Icon}>{t('Advance paid')}: −{formatTaka(advanceTotal)} • {t('due')}: {formatTaka(order.dueAmount)}</CardLine>}
        <CardLine icon={CreditCardIcon}>{t('Paid by')}: {t('online')}</CardLine>
        <li className="flex flex-wrap items-center gap-[8px] text-[14px] font-semibold">
          <HugeiconsIcon icon={UserIcon} size={18} className="shrink-0" />
          <span>{t('Tip the specialist')}:</span>
          {TIP_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setSelectedPreset(selectedPreset === preset ? null : preset);
                setCustomTip('');
              }}
              aria-pressed={selectedPreset === preset && !customTip}
              className={`cursor-pointer rounded-[8px] px-[10px] py-[4px] text-[13px] font-semibold ${
                selectedPreset === preset && !customTip ? 'bg-primary text-white' : 'bg-secondary'
              }`}
            >
              {formatTaka(preset)}
            </button>
          ))}
          <input
            inputMode="numeric"
            value={customTip}
            onChange={(event) => {
              // Digits only, capped at the backend's tip limit; an empty box falls back to the chip.
              const digits = event.target.value.replace(/\D/g, '').replace(/^0+/, '');
              setCustomTip(Number(digits) > MAX_TIP ? String(MAX_TIP) : digits);
              setSelectedPreset(null);
            }}
            placeholder={t('৳ 250...')}
            className="w-[90px] border-b border-ink bg-transparent text-[13px] outline-none"
          />
        </li>
      </ul>

      {isPaying ? (
        <div className="mt-[14px]">
          <PaymentMethods purpose="ORDER_COMPLETION" orderId={order.id} amount={Number(order.dueAmount)} tipAmount={tipAmount} />
        </div>
      ) : (
        <footer className="mt-[16px] flex items-center justify-end gap-[10px]">
          <button
            type="button"
            disabled={settle.isPending}
            onClick={() => (hasNothingToPay ? settle.mutate() : setIsPaying(true))}
            className="btn-solid-ink cursor-pointer rounded-[10px] bg-black px-[18px] py-[10px] text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-ink/30"
          >
            {hasNothingToPay
              ? settle.isPending
                ? t('Completing...')
                : t('Accept — already paid')
              : `${t('Accept & Pay')}- ${formatTaka(payableAmount)}`}
          </button>
        </footer>
      )}
    </article>
  );
}
