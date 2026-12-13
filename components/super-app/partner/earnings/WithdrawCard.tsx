'use client';

import { useState } from 'react';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useMyWithdrawals } from '@/hooks/useWithdrawals';
import { PayoutMethod, PartnerWalletCard } from '@/types/partner-earnings.types';
import { ChipRow } from '../../ChipRow';
import { formatLongDate, formatNumber } from './earnings-format';
import { PAYOUT_METHOD_LABEL, WITHDRAWAL_STATUS_CLASS, WITHDRAWAL_STATUS_LABEL, payoutDestination } from './withdrawal-labels';

const inputClass = 'h-[40px] w-full rounded-[8px] border border-line bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const labelClass = 'mb-[4px] mt-[10px] block text-[13px] font-semibold text-ink';
const primaryButton = 'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';
const METHOD_CHIPS = (['BKASH', 'NAGAD', 'BANK'] as const).map((id) => ({ id, label: PAYOUT_METHOD_LABEL[id] }));

type Clearance = { amount: number; availableAt: string };
const DAY_MS = 24 * 60 * 60 * 1000;

/** "in 3 more days" / "today", counted in whole days (same as the backend's message). */
const daysLeft = (iso: string) => {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS);
  return days <= 0 ? 'today' : `in ${formatNumber(days)} more days`;
};

/** The held money grouped by the day it becomes withdrawable. */
function clearanceByDay(steps: Clearance[]) {
  const byDay = new Map<string, number>();
  for (const step of steps) byDay.set(daysLeft(step.availableAt), (byDay.get(daysLeft(step.availableAt)) ?? 0) + step.amount);
  return [...byDay.entries()].map(([when, amount]) => ({ when, amount }));
}

/** Why more than `available` cannot go now: "You can withdraw at most ৳500 now. The remaining ৳1500 in 3 more days ...". */
function heldText(available: number, steps: Clearance[]) {
  const nowPart = available > 0 ? `You can withdraw at most ${formatTaka(available)} now.` : 'No money can be withdrawn right now.';
  const days = clearanceByDay(steps);
  const held = days.reduce((sum, day) => sum + day.amount, 0);
  if (held <= 0) return nowPart;
  const when =
    days.length === 1
      ? `The remaining ${formatTaka(held)} can be withdrawn ${days[0].when}`
      : `The remaining ${formatTaka(held)}: ${days.map((day) => `${formatTaka(day.amount)} ${day.when}`).join(', ')}`;
  return `${nowPart} ${when}, because the revision period for that money has not ended yet.`;
}

/*
<<<<<<< Updated upstream
 * The partner's balance and "উইথড্র করুন". Online jobs' share is in the balance at once (so taking online is as good
=======
 * The partner's balance and "Withdraw". Online jobs' share is in the balance at once (so taking online is as good
>>>>>>> Stashed changes
 * as cash); only withdrawing waits for each job's revision period. The card shows the whole balance, what can go now
 * and when the rest can; asking for more than can go now explains the same. Asking holds the amount at once; an admin
 * sends it and marks it paid.
 */
export function WithdrawCard({ userId, wallet }: { userId: string; wallet: PartnerWalletCard }) {
  const { list, request, cancel } = useMyWithdrawals(userId);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const withdrawals = list.data ?? [];
  const hasPending = withdrawals.some((item) => item.status === 'PENDING');
  const totalBalance = wallet.totalBalance ?? wallet.availableForWithdrawal + wallet.pendingClearance;
  const heldDays = clearanceByDay(wallet.upcomingClearances ?? []);
  // Open the form with anything in the balance: it says what can go now and when the rest can.
  const canWithdraw = !hasPending && totalBalance >= wallet.minWithdrawal;

  return (
    <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
      <div className="flex items-start justify-between gap-[12px]">
        <span className="flex flex-col">
          <span className="text-[13px] font-semibold text-muted">Total balance</span>
          <span className="text-[26px] font-semibold tracking-[-0.5px] text-primary">{formatTaka(totalBalance)}</span>
          <span className="text-[13px] font-medium text-ink">{formatTaka(wallet.availableForWithdrawal)} can be withdrawn now</span>
        </span>
        {!isFormOpen && (
          <button type="button" disabled={!canWithdraw} onClick={() => setIsFormOpen(true)} className={primaryButton}>
            Withdraw
          </button>
        )}
      </div>

      {wallet.pendingClearance > 0 && (
        <div className="mt-[10px] rounded-[10px] bg-surface px-[12px] py-[10px] text-[12px] font-medium text-muted">
          <p>
            Revision period running: <span className="font-semibold text-ink">{formatTaka(wallet.pendingClearance)}</span> (in the balance, withdrawable once the period ends)
          </p>
          {heldDays.length > 0 && (
            <ul className="mt-[4px] flex flex-col gap-[2px]">
              {heldDays.map((day) => (
                <li key={day.when} className="flex justify-between gap-[8px]">
                  <span>{day.when}</span>
                  <span className="font-semibold text-ink">{formatTaka(day.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <dl className="mt-[10px] grid grid-cols-2 gap-[8px] text-[12px] font-medium">
        <div>
          <dt className="text-muted">In a request</dt>
          <dd className="text-[14px] font-semibold text-ink">{formatTaka(wallet.pendingWithdrawal)}</dd>
        </div>
        <div>
          <dt className="text-muted">Withdrawn in total</dt>
          <dd className="text-[14px] font-semibold text-ink">{formatTaka(wallet.withdrawn)}</dd>
        </div>
      </dl>

      {!isFormOpen && (
        <p className="mt-[10px] text-[12px] font-medium leading-relaxed text-muted">
          {hasPending
            ? 'One request is waiting. You can withdraw again once it is finished.'
            : `Money from online payments reaches the balance at once; it can be withdrawn after the job's ${formatNumber(wallet.clearanceDays)}-day revision period ends. The smallest withdrawal is ${formatTaka(wallet.minWithdrawal)}.`}
        </p>
      )}

      {isFormOpen && (
        <WithdrawForm
          total={totalBalance}
          clearances={wallet.upcomingClearances ?? []}
          available={wallet.availableForWithdrawal}
          minimum={wallet.minWithdrawal}
          isSending={request.isPending}
          onCancel={() => setIsFormOpen(false)}
          onSubmit={(input) => request.mutate(input, { onSuccess: () => setIsFormOpen(false) })}
        />
      )}

      {withdrawals.length > 0 && (
        <>
          <p className="mb-[8px] mt-[18px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">Withdrawal history</p>
          <ul className="flex flex-col gap-[8px]">
            {withdrawals.slice(0, 10).map((item) => (
              <li key={item.id} className="rounded-[12px] border border-line p-[10px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="text-[15px] font-semibold text-ink">{formatTaka(item.amount)}</span>
                  <span className={`rounded-full px-[8px] py-[1px] text-[11px] font-semibold ${WITHDRAWAL_STATUS_CLASS[item.status]}`}>{WITHDRAWAL_STATUS_LABEL[item.status]}</span>
                </div>
                <p className="mt-[2px] text-[12px] font-medium text-muted">
                  {payoutDestination(item)} · {formatLongDate(item.createdAt)}
                </p>
                {item.transactionRef && <p className="text-[12px] font-medium text-ink">Transaction ID: {item.transactionRef}</p>}
                {item.status === 'REJECTED' && item.reviewNote && <p className="text-[12px] font-medium text-[#d64545]">Reason: {item.reviewNote}</p>}
                {item.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={cancel.isPending}
                    onClick={() => cancel.mutate(item.id)}
                    className="mt-[6px] cursor-pointer text-[13px] font-semibold text-[#d64545] hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Cancel the request
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function WithdrawForm({ total, clearances, available, minimum, isSending, onCancel, onSubmit }: {
  total: number;
  clearances: Clearance[];
  available: number;
  minimum: number;
  isSending: boolean;
  onCancel: () => void;
  onSubmit: (input: { amount: number; method: PayoutMethod; accountNumber: string; accountName: string; bankName?: string; branchName?: string }) => void;
}) {
  const [amount, setAmount] = useState(String(Math.floor(available >= minimum ? available : total)));
  const [method, setMethod] = useState<PayoutMethod>('BKASH');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');

  const value = Number(amount);
  const isBank = method === 'BANK';
  const amountError =
    !Number.isInteger(value) || value <= 0 ? 'Write a whole amount' : value < minimum ? `At least ${formatTaka(minimum)}` : value > total ? `Your balance is ${formatTaka(total)}` : null;
  // In the balance but still in its revision period: say how much can go now and when the rest can.
  const heldWarning = !amountError && value > available ? heldText(available, clearances) : null;
  const numberError = !isBank && accountNumber !== '' && !/^01[3-9]\d{8}$/.test(accountNumber.trim()) ? 'Write an 11-digit number, for example 01712345678' : null;
  const isReady =
    !amountError && !heldWarning && !numberError && accountNumber.trim() !== '' && accountName.trim() !== '' && (!isBank || bankName.trim() !== '') && !isSending;

  return (
    <div className="mt-[14px] border-t border-line pt-[12px]">
      <label className={labelClass} htmlFor="withdraw-amount">Amount (৳)</label>
      <input id="withdraw-amount" type="number" inputMode="numeric" min={minimum} max={total} step={1} value={amount} onChange={(event) => setAmount(event.target.value)} className={inputClass} />
      {amountError && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">{amountError}</p>}
      {heldWarning && (
        <p className="mt-[6px] rounded-[10px] bg-[#fff4e5] px-[10px] py-[8px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
          {heldWarning}
          {available >= minimum && (
            <button type="button" onClick={() => setAmount(String(Math.floor(available)))} className="ml-[6px] cursor-pointer font-semibold underline">
              Withdraw {formatTaka(available)}
            </button>
          )}
        </p>
      )}

      <p className={labelClass}>Where to send it</p>
      <ChipRow chips={METHOD_CHIPS} activeId={method} onSelect={setMethod} label="Payout method" rowClassName="pb-[4px]" />

      <label className={labelClass} htmlFor="withdraw-number">{isBank ? 'Account number' : `${PAYOUT_METHOD_LABEL[method]} number`}</label>
      <input
        id="withdraw-number"
        inputMode={isBank ? 'text' : 'tel'}
        maxLength={isBank ? 40 : 11}
        value={accountNumber}
        onChange={(event) => setAccountNumber(event.target.value)}
        placeholder={isBank ? '' : '01XXXXXXXXX'}
        className={inputClass}
      />
      {numberError && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">{numberError}</p>}

      <label className={labelClass} htmlFor="withdraw-name">Account name</label>
      <input id="withdraw-name" maxLength={100} value={accountName} onChange={(event) => setAccountName(event.target.value)} className={inputClass} />

      {isBank && (
        <>
          <label className={labelClass} htmlFor="withdraw-bank">Bank name</label>
          <input id="withdraw-bank" maxLength={100} value={bankName} onChange={(event) => setBankName(event.target.value)} className={inputClass} />
          <label className={labelClass} htmlFor="withdraw-branch">Branch (optional)</label>
          <input id="withdraw-branch" maxLength={100} value={branchName} onChange={(event) => setBranchName(event.target.value)} className={inputClass} />
        </>
      )}

      <p className="mt-[10px] text-[12px] font-medium text-muted">Sending a request sets the money aside from the balance. Once an admin pays it, the transaction ID shows here.</p>

      <div className="mt-[12px] flex gap-[8px]">
        <button
          type="button"
          disabled={!isReady}
          onClick={() =>
            onSubmit({
              amount: value,
              method,
              accountNumber: accountNumber.trim(),
              accountName: accountName.trim(),
              ...(isBank ? { bankName: bankName.trim(), ...(branchName.trim() ? { branchName: branchName.trim() } : {}) } : {}),
            })
          }
          className={primaryButton}
        >
          {isSending ? 'Sending...' : 'Send the request'}
        </button>
        <button type="button" onClick={onCancel} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface">
          Discard
        </button>
      </div>
    </div>
  );
}
