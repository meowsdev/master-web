'use client';

import { useState } from 'react';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { usePartnerWallet } from '@/hooks/usePartnerWallet';
import { useMyDueCash, usePayDueCash } from '@/hooks/useDueCash';
import { BkashManualPay } from '../../payment/BkashManualPay';
import { ChipRow } from '../../ChipRow';

type PayMode = 'ONLINE' | 'CASH';
const MODES = [
  { id: 'ONLINE', label: 'Online' },
  { id: 'CASH', label: 'Cash' },
] as const;

const fieldClass = 'h-[44px] w-full rounded-[10px] border border-line bg-white px-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary';

/*
<<<<<<< Updated upstream
 * "বকেয়া পরিশোধ": what the partner owes the platform (commission on cash jobs) and paying it, at the top of "আয়"
=======
 * "Paying the due": what the partner owes the platform (commission on cash jobs) and paying it, at the top of "Earnings"
>>>>>>> Stashed changes
 * (owner, 2026-12-09: Pay Now opens this panel instead of a pop-up). Nothing shows when nothing is due.
 * - Online: bKash send money to the company's number, by hand (owner, 2026-12-11): the TrxID and a screenshot go
 *   to the office, and the due drops once they confirm the money arrived.
<<<<<<< Updated upstream
 * - ক্যাশ (owner, 2026-12-09, every partner): write how much was paid, any amount up to the due (৳500 due: ৳200 now,
=======
 * - Cash (owner, 2026-12-09, every partner): write how much was paid, any amount up to the due (৳500 due: ৳200 now,
>>>>>>> Stashed changes
 *   the rest later is fine). It goes to the counselor of their latest cash order (or the admins); the due goes down
 *   when they accept it.
 */
export function PayDueCard({ userId }: { userId: string }) {
  const { dueAmount, isCompanyEmployee, pendingCash } = usePartnerWallet(userId);
  const [mode, setMode] = useState<PayMode>('ONLINE');
  const { data: cash, isLoading: isCashLoading } = useMyDueCash(userId, dueAmount > 0 && mode === 'CASH');
  const [amount, setAmount] = useState('');
  const payCash = usePayDueCash(userId, () => setAmount(''));
  if (dueAmount <= 0 && pendingCash.length === 0) return null;

  const maxAmount = cash?.maxAmount ?? 0;
  const cashAmount = Number(amount);
  const isAmountValid = cashAmount > 0 && cashAmount <= maxAmount;

  return (
    <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
      <p className="text-[13px] font-semibold text-muted">Due</p>
      <p className="text-[26px] font-semibold tracking-[-0.5px] text-[#d64545]">{formatTaka(dueAmount)}</p>
      <p className="text-[12px] font-medium text-muted">
        {isCompanyEmployee
          ? 'Money from cash jobs. You still get orders while you owe it; pay online or in cash to a counselor.'
          : 'The platform commission on cash jobs. You cannot take new orders until it is paid.'}
      </p>

      {pendingCash.length > 0 && (
        <ul className="mt-[10px] flex flex-col gap-[6px]">
          {pendingCash.map((payment) => (
            <li key={payment.id} className="rounded-[10px] bg-[#fff4e5] px-[10px] py-[6px] text-[12px] font-semibold text-[#b7791f]">
              Cash {formatTaka(payment.amount)}{payment.referenceCode ? ` · #${payment.referenceCode}` : ''} · waiting to be accepted
            </li>
          ))}
        </ul>
      )}

      {dueAmount > 0 && (
        <>
          <div className="mt-[12px]">
            <ChipRow chips={MODES} activeId={mode} onSelect={setMode} label="How to pay" rowClassName="py-[2px]" />
          </div>

          {mode === 'ONLINE' ? (
            <div className="mt-[12px]">
<<<<<<< Updated upstream
              <BkashManualPay purpose="PARTNER_DUE" amount={dueAmount} submitLabel={`${formatTaka(dueAmount)} পাঠিয়েছি`} />
=======
              <BkashManualPay purpose="PARTNER_DUE" amount={dueAmount} submitLabel={`I have sent ${formatTaka(dueAmount)}`} />
>>>>>>> Stashed changes
            </div>
          ) : (
            <div className="mt-[12px] flex flex-col gap-[8px]">
              <p className="text-[12px] font-medium leading-relaxed text-muted">
                Write how much you handed over: all of it or any part. The due drops once a counselor accepts it.
              </p>
              <input
                type="number"
                inputMode="decimal"
                min={1}
                max={maxAmount || undefined}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={isCashLoading ? 'Loading...' : `At most ${formatTaka(maxAmount)}`}
                aria-label="Amount"
                className={fieldClass}
              />
              {cash && (
                <p className="text-[12px] font-medium text-muted">
                  The request goes to: {cash.receiver ? `counselor ${cash.receiver.name ?? ''}`.trim() : 'an admin'}
                  {cashAmount > maxAmount && <span className="font-semibold text-[#d64545]"> · at most {formatTaka(maxAmount)}</span>}
                  {maxAmount <= 0 && <span className="font-semibold text-[#b7791f]"> · the whole due is waiting to be accepted</span>}
                </p>
              )}
              <button
                type="button"
                disabled={!isAmountValid || payCash.isPending}
                onClick={() => payCash.mutate(cashAmount)}
                className="btn-solid-ink h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {payCash.isPending ? 'Sending...' : isAmountValid ? `I handed over ${formatTaka(cashAmount)} in cash` : 'I handed over the cash'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
