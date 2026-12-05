'use client';

import { useState } from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { CreditCardIcon, Invoice01Icon, UserIcon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useOrderPayment } from '@/hooks/useOrderPayment';
import { OnlinePaymentMethod } from '@/services/order-completion.service';
import { Order } from '@/types/order.types';
import { PaymentMethodPicker } from './PaymentMethodPicker';
import { PaymentSummaryCard } from './PaymentSummaryCard';

const TIP_PRESETS = [50, 100];
/** Same limit the backend enforces (MAX_TIP_AMOUNT). */
const MAX_TIP = 5000;

function Line({ icon, children }: { icon: IconSvgElement; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-[10px] text-[14px] font-semibold text-ink">
      <HugeiconsIcon icon={icon} size={18} className="shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  );
}

/*
 * "Service completed" card, shown once the provider finishes.
 * - Cash: nothing to do, the order is already completed (disabled "Accepted & Completed").
 * - Online, unpaid: tip chips, then Accept & Pay -> pick bKash / Nagad / card -> pay.
 * - Online, paid: payment success and a disabled "Paid" button.
 */
export function CompletionCard({ order, userId }: { order: Order; userId: string }) {
  const payment = order.paymentAndTip;
  // The chip and the typed amount are kept apart. Deriving the box from the total made "500" -> backspace
  // -> "50" match the ৳50 chip and blank the whole box.
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [customTip, setCustomTip] = useState('');
  const tipAmount = customTip ? Number(customTip) : (selectedPreset ?? 0);
  const [isChoosingMethod, setIsChoosingMethod] = useState(false);
  const [method, setMethod] = useState<OnlinePaymentMethod | null>(null);
  const pay = useOrderPayment(order.id, userId);

  if (!payment) return null;

  const isAwaitingPayment = payment.paymentMode === 'ONLINE' && payment.confirmationStatus === 'PENDING' && !pay.isSuccess;
  const payableAmount = Number(order.dueAmount) + tipAmount;
  // Early payments are already off the due; the card shows them so the customer sees why the amount is smaller.
  const advanceTotal = (order.advancePayments ?? []).reduce((sum, advance) => sum + Number(advance.amount), 0);

  // Settled (cash or online): the same bill / tip / total card the provider sees.
  if (!isAwaitingPayment) return <PaymentSummaryCard order={order} viewer="CUSTOMER" />;

  return (
    // Unpaid: a card asking the customer to act.
    <article className="w-full max-w-[460px] self-center rounded-[16px] bg-gradient-to-b from-white to-secondary p-[16px] text-ink shadow-sm">
      <h3 className="text-[14px] font-semibold">সার্ভিস সফলভাবে সম্পন্ন হয়েছে!</h3>

      <ul className="mt-[14px] flex flex-col gap-[12px]">
        <Line icon={Invoice01Icon}>বিল সামারি: সার্ভিস ও পার্টস খরচ: {formatTaka(order.totalPrice)}</Line>
        {advanceTotal > 0 && <Line icon={Wallet01Icon}>অগ্রিম পরিশোধ: −{formatTaka(advanceTotal)} • বাকি: {formatTaka(order.dueAmount)}</Line>}
        <Line icon={CreditCardIcon}>পেমেন্ট পদ্ধতি: অনলাইন</Line>
        <li className="flex flex-wrap items-center gap-[8px] text-[14px] font-semibold">
          <HugeiconsIcon icon={UserIcon} size={18} className="shrink-0" />
          <span>টেকনিশিয়ানকে টিপস দিন:</span>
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
            placeholder="৳ ২৫০..."
            className="w-[90px] border-b border-ink bg-transparent text-[13px] outline-none"
          />
        </li>
      </ul>

      {isChoosingMethod && (
        <div className="mt-[14px]">
          <p className="mb-[8px] text-[13px] font-semibold">পেমেন্ট মাধ্যম বেছে নিন</p>
          <PaymentMethodPicker selected={method} onSelect={setMethod} />
        </div>
      )}

      <footer className="mt-[16px] flex items-center justify-end gap-[10px]">
        <button
          type="button"
          disabled={pay.isPending || (isChoosingMethod && !method)}
          onClick={() => {
            if (!isChoosingMethod) return setIsChoosingMethod(true);
            if (method) pay.mutate({ method, tipAmount });
          }}
          className="btn-solid-ink cursor-pointer rounded-[10px] bg-black px-[18px] py-[10px] text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-ink/30"
        >
          {isChoosingMethod ? (pay.isPending ? 'Processing...' : `Pay- ${formatTaka(payableAmount)}`) : `Accept & Pay- ${formatTaka(payableAmount)}`}
        </button>
      </footer>
    </article>
  );
}
