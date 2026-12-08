'use client';

import { useState } from 'react';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useProviderWallet } from '@/hooks/useProviderWallet';
import { useMyDueCash, usePayDueCash } from '@/hooks/useDueCash';
import { OnlinePaymentMethod } from '@/services/order-completion.service';
import { ChipRow } from '../../ChipRow';
import { PaymentMethodPicker } from '../../order-chat/PaymentMethodPicker';

type PayMode = 'ONLINE' | 'CASH';
const MODES = [
  { id: 'ONLINE', label: 'অনলাইন' },
  { id: 'CASH', label: 'ক্যাশ' },
] as const;

const fieldClass = 'h-[44px] w-full rounded-[10px] border border-line bg-white px-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary';

/*
 * "বকেয়া পরিশোধ": what the provider owes the platform (commission on cash jobs) and paying it, at the top of "আয়"
 * (owner, 2026-12-09: Pay Now opens this panel instead of a pop-up). Nothing shows when nothing is due.
 * - অনলাইন: the whole due by bKash / Nagad / card, as before.
 * - ক্যাশ (owner, 2026-12-09, every provider): write how much was paid, any amount up to the due (৳500 due: ৳200 now,
 *   the rest later is fine). It goes to the counselor of their latest cash order (or the admins); the due goes down
 *   when they accept it.
 */
export function PayDueCard({ userId }: { userId: string }) {
  const { dueAmount, payDue, isCompanyEmployee, pendingCash } = useProviderWallet(userId);
  const [mode, setMode] = useState<PayMode>('ONLINE');
  const [method, setMethod] = useState<OnlinePaymentMethod | null>(null);
  const { data: cash, isLoading: isCashLoading } = useMyDueCash(userId, dueAmount > 0 && mode === 'CASH');
  const [amount, setAmount] = useState('');
  const payCash = usePayDueCash(userId, () => setAmount(''));
  if (dueAmount <= 0 && pendingCash.length === 0) return null;

  const maxAmount = cash?.maxAmount ?? 0;
  const cashAmount = Number(amount);
  const isAmountValid = cashAmount > 0 && cashAmount <= maxAmount;

  return (
    <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
      <p className="text-[13px] font-semibold text-muted">বকেয়া (Due)</p>
      <p className="text-[26px] font-semibold tracking-[-0.5px] text-[#d64545]">{formatTaka(dueAmount)}</p>
      <p className="text-[12px] font-medium text-muted">
        {isCompanyEmployee
          ? 'ক্যাশ কাজের টাকা। ডিউ থাকলেও আপনি অর্ডার পাবেন; অনলাইনে বা ক্যাশে কাউন্সিলরকে দিয়ে পরিশোধ করুন।'
          : 'ক্যাশ কাজের প্ল্যাটফর্ম কমিশন। পরিশোধ না করা পর্যন্ত নতুন অর্ডার নেওয়া যাবে না।'}
      </p>

      {pendingCash.length > 0 && (
        <ul className="mt-[10px] flex flex-col gap-[6px]">
          {pendingCash.map((payment) => (
            <li key={payment.id} className="rounded-[10px] bg-[#fff4e5] px-[10px] py-[6px] text-[12px] font-semibold text-[#b7791f]">
              ক্যাশ {formatTaka(payment.amount)}{payment.referenceCode ? ` · #${payment.referenceCode}` : ''} · গ্রহণের অপেক্ষায়
            </li>
          ))}
        </ul>
      )}

      {dueAmount > 0 && (
        <>
          <div className="mt-[12px]">
            <ChipRow chips={MODES} activeId={mode} onSelect={setMode} label="কীভাবে পরিশোধ" rowClassName="py-[2px]" />
          </div>

          {mode === 'ONLINE' ? (
            <>
              <div className="mt-[12px]">
                <PaymentMethodPicker selected={method} onSelect={setMethod} />
              </div>
              <button
                type="button"
                disabled={!method || payDue.isPending}
                onClick={() => method && payDue.mutate(method, { onSuccess: () => setMethod(null) })}
                className="btn-solid-ink mt-[12px] h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {payDue.isPending ? 'Processing...' : `Pay ${formatTaka(dueAmount)}`}
              </button>
            </>
          ) : (
            <div className="mt-[12px] flex flex-col gap-[8px]">
              <p className="text-[12px] font-medium leading-relaxed text-muted">
                কত টাকা দিলেন লিখুন: পুরোটা বা যেকোনো অংশ। কাউন্সিলর গ্রহণ করলে ডিউ কমবে।
              </p>
              <input
                type="number"
                inputMode="decimal"
                min={1}
                max={maxAmount || undefined}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={isCashLoading ? 'লোড হচ্ছে...' : `সর্বোচ্চ ${formatTaka(maxAmount)}`}
                aria-label="টাকার পরিমাণ"
                className={fieldClass}
              />
              {cash && (
                <p className="text-[12px] font-medium text-muted">
                  রিকোয়েস্ট যাবে: {cash.receiver ? `কাউন্সিলর ${cash.receiver.name ?? ''}`.trim() : 'অ্যাডমিন'}
                  {cashAmount > maxAmount && <span className="font-semibold text-[#d64545]"> · সর্বোচ্চ {formatTaka(maxAmount)}</span>}
                  {maxAmount <= 0 && <span className="font-semibold text-[#b7791f]"> · পুরো ডিউর ক্যাশ গ্রহণের অপেক্ষায়</span>}
                </p>
              )}
              <button
                type="button"
                disabled={!isAmountValid || payCash.isPending}
                onClick={() => payCash.mutate(cashAmount)}
                className="btn-solid-ink h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {payCash.isPending ? 'পাঠানো হচ্ছে...' : isAmountValid ? `ক্যাশ ${formatTaka(cashAmount)} জমা দিয়েছি` : 'ক্যাশ জমা দিয়েছি'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
