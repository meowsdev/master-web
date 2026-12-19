'use client';

import { useState } from 'react';
import { useT, translate } from '@/lib/i18n';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useMyWithdrawals } from '@/hooks/useWithdrawals';
import { PayoutMethod, PartnerWalletCard } from '@/types/partner-earnings.types';
import { ChipRow } from '../../ChipRow';
import { formatLongDate, formatNumber } from './earnings-format';
import { PAYOUT_METHOD_LABEL, WITHDRAWAL_STATUS_CLASS, WITHDRAWAL_STATUS_LABEL, payoutDestination } from './withdrawal-labels';

const inputClass = 'h-[40px] w-full rounded-[8px] border border-line bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const labelClass = 'mb-[4px] mt-[10px] block text-[13px] font-semibold text-ink';
/* Money buttons are solid black, like Pay Now (owner, 2026-12-05). */
const moneyButton =
  'btn-solid-ink h-[40px] cursor-pointer rounded-[10px] bg-ink px-[16px] text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40';
const cardLabel = 'text-[11px] font-semibold uppercase tracking-[0.4px] text-muted';
const METHOD_CHIPS = (['BKASH', 'NAGAD', 'BANK'] as const).map((id) => ({ id, label: PAYOUT_METHOD_LABEL[id] }));

type Clearance = { amount: number; availableAt: string };
const DAY_MS = 24 * 60 * 60 * 1000;

/** "in 3 more days" / "today", counted in whole days (same as the backend's message). */
const daysLeft = (iso: string) => {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS);
  return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${formatNumber(days)} days`;
};

/** The held money grouped by the day it becomes withdrawable. */
function clearanceByDay(steps: Clearance[]) {
  const byDay = new Map<string, number>();
  for (const step of steps) byDay.set(daysLeft(step.availableAt), (byDay.get(daysLeft(step.availableAt)) ?? 0) + step.amount);
  return [...byDay.entries()].map(([when, amount]) => ({ when, amount }));
}

/** Why more than `available` cannot go now: "You can withdraw at most ৳500 now. The remaining ৳1500 in 3 more days ...". */
function heldText(available: number, steps: Clearance[]) {
  const nowPart = available > 0 ? `${translate('You can withdraw')} ${formatTaka(available)} ${translate('now.')}` : translate('Nothing can be withdrawn right now.');
  const days = clearanceByDay(steps);
  const held = days.reduce((sum, day) => sum + day.amount, 0);
  if (held <= 0) return nowPart;
  const when =
    days.length === 1
      ? `${translate('The rest,')} ${formatTaka(held)}, ${days[0].when}`
      : `${translate('The rest,')} ${formatTaka(held)}: ${days.map((day) => `${formatTaka(day.amount)} ${day.when}`).join(', ')}`;
  return `${nowPart} ${when}: ${translate('its revision period has not ended yet.')}`;
}

/*
 * The partner's balance and "Withdraw". Online jobs' share is in the balance at once (so taking online is as good
 * as cash); only withdrawing waits for each job's revision period. The card shows the whole balance, what can go now
 * and when the rest can; asking for more than can go now explains the same. Asking holds the amount at once; an admin
 * sends it and marks it paid.
 */
export function WithdrawCard({ userId, wallet }: { userId: string; wallet: PartnerWalletCard }) {
  const t = useT();
  const { list, request, cancel } = useMyWithdrawals(userId);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const withdrawals = list.data ?? [];
  const hasPending = withdrawals.some((item) => item.status === 'PENDING');
  const totalBalance = wallet.totalBalance ?? wallet.availableForWithdrawal + wallet.pendingClearance;
  const heldDays = clearanceByDay(wallet.upcomingClearances ?? []);
  // Open the form with anything in the balance: it says what can go now and when the rest can.
  const canWithdraw = !hasPending && totalBalance >= wallet.minWithdrawal;

  return (
    <div className="mb-[12px] overflow-hidden rounded-[14px] border border-line bg-white">
      {/* The balance, then the three figures that explain it, then one line of rules: three bands, no clutter. */}
      <div className="flex items-center justify-between gap-[12px] p-[16px]">
        <span className="flex flex-col">
          <span className={cardLabel}>{t('Total balance')}</span>
          <span className="mt-[2px] text-[28px] font-semibold leading-none tracking-[-0.6px] text-ink">{formatTaka(totalBalance)}</span>
        </span>
        {!isFormOpen && (
          <button type="button" disabled={!canWithdraw} onClick={() => setIsFormOpen(true)} className={moneyButton}>
            {t('Withdraw')}
          </button>
        )}
      </div>

      <dl className="grid grid-cols-3 divide-x divide-line border-t border-line">
        <Figure label={t('Available')} value={formatTaka(wallet.availableForWithdrawal)} isLead />
        <Figure label={t('Requested')} value={formatTaka(wallet.pendingWithdrawal)} />
        <Figure label={t('Withdrawn')} value={formatTaka(wallet.withdrawn)} />
      </dl>

      {wallet.pendingClearance > 0 && (
        <div className="border-t border-line bg-surface px-[16px] py-[10px] text-[12px] font-medium text-muted">
          <p>
            {t('On hold')} <span className="font-semibold text-ink">{formatTaka(wallet.pendingClearance)}</span> · {t('frees up when the revision period ends')}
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

      {!isFormOpen && (
        <p className="border-t border-line px-[16px] py-[10px] text-[12px] font-medium text-muted">
          {hasPending
            ? t('A request is pending. You can withdraw again once it is settled.')
            : `${t('Paid instantly · withdrawable after')} ${formatNumber(wallet.clearanceDays)} ${t('days · min')} ${formatTaka(wallet.minWithdrawal)}`}
        </p>
      )}
      <div className={`px-[16px] ${isFormOpen || withdrawals.length > 0 ? 'pb-[16px]' : ''}`}>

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
          <p className="mb-[8px] mt-[16px] text-[11px] font-semibold uppercase tracking-[0.4px] text-muted">{t('Withdrawal history')}</p>
          <ul className="flex flex-col gap-[8px]">
            {withdrawals.slice(0, 10).map((item) => (
              <li key={item.id} className="rounded-[12px] border border-line p-[10px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="text-[15px] font-semibold text-ink">{formatTaka(item.amount)}</span>
                  <span className={`rounded-full px-[8px] py-[1px] text-[11px] font-semibold ${WITHDRAWAL_STATUS_CLASS[item.status]}`}>{t(WITHDRAWAL_STATUS_LABEL[item.status])}</span>
                </div>
                <p className="mt-[2px] text-[12px] font-medium text-muted">
                  {payoutDestination(item)} · {formatLongDate(item.createdAt)}
                </p>
                {item.transactionRef && <p className="text-[12px] font-medium text-ink">{t('Transaction ID')}: {item.transactionRef}</p>}
                {item.status === 'REJECTED' && item.reviewNote && <p className="text-[12px] font-medium text-[#d64545]">{t('Reason')}: {item.reviewNote}</p>}
                {item.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={cancel.isPending}
                    onClick={() => cancel.mutate(item.id)}
                    className="mt-[6px] cursor-pointer text-[13px] font-semibold text-[#d64545] hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {t('Cancel the request')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      </div>
    </div>
  );
}

/** One figure under the balance: label on top, amount below, the one that matters in the brand green. */
function Figure({ label, value, isLead = false }: { label: string; value: string; isLead?: boolean }) {
  const t = useT();

  return (
    <div className="px-[12px] py-[10px]">
      <dt className={cardLabel}>{t(label)}</dt>
      <dd className={`mt-[2px] text-[15px] font-semibold ${isLead ? 'text-primary' : 'text-ink'}`}>{value}</dd>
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
  const t = useT();
  const [amount, setAmount] = useState(String(Math.floor(available >= minimum ? available : total)));
  const [method, setMethod] = useState<PayoutMethod>('BKASH');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');

  const value = Number(amount);
  const isBank = method === 'BANK';
  const amountError =
    !Number.isInteger(value) || value <= 0 ? t('Write a whole amount') : value < minimum ? `${t('At least')} ${formatTaka(minimum)}` : value > total ? `${t('Your balance is')} ${formatTaka(total)}` : null;
  // In the balance but still in its revision period: say how much can go now and when the rest can.
  const heldWarning = !amountError && value > available ? heldText(available, clearances) : null;
  const numberError = !isBank && accountNumber !== '' && !/^01[3-9]\d{8}$/.test(accountNumber.trim()) ? t('Write an 11-digit number') : null;
  const isReady =
    !amountError && !heldWarning && !numberError && accountNumber.trim() !== '' && accountName.trim() !== '' && (!isBank || bankName.trim() !== '') && !isSending;

  return (
    <div className="mt-[14px] border-t border-line pt-[12px]">
      <label className={labelClass} htmlFor="withdraw-amount">{t('Amount (৳)')}</label>
      <input id="withdraw-amount" type="number" inputMode="numeric" min={minimum} max={total} step={1} value={amount} onChange={(event) => setAmount(event.target.value)} className={inputClass} />
      {amountError && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">{amountError}</p>}
      {heldWarning && (
        <p className="mt-[6px] rounded-[10px] bg-[#fff4e5] px-[10px] py-[8px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
          {heldWarning}
          {available >= minimum && (
            <button type="button" onClick={() => setAmount(String(Math.floor(available)))} className="ml-[6px] cursor-pointer font-semibold underline">
              {t('Withdraw')} {formatTaka(available)}
            </button>
          )}
        </p>
      )}

      <p className={labelClass}>{t('Where to send it')}</p>
      <ChipRow chips={METHOD_CHIPS} activeId={method} onSelect={setMethod} label={t('Payout method')} rowClassName="pb-[4px]" />

      <label className={labelClass} htmlFor="withdraw-number">{isBank ? t('Account number') : `${PAYOUT_METHOD_LABEL[method]} ${t('number')}`}</label>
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

      <label className={labelClass} htmlFor="withdraw-name">{t('Account name')}</label>
      <input id="withdraw-name" maxLength={100} value={accountName} onChange={(event) => setAccountName(event.target.value)} className={inputClass} />

      {isBank && (
        <>
          <label className={labelClass} htmlFor="withdraw-bank">{t('Bank name')}</label>
          <input id="withdraw-bank" maxLength={100} value={bankName} onChange={(event) => setBankName(event.target.value)} className={inputClass} />
          <label className={labelClass} htmlFor="withdraw-branch">{t('Branch (optional)')}</label>
          <input id="withdraw-branch" maxLength={100} value={branchName} onChange={(event) => setBranchName(event.target.value)} className={inputClass} />
        </>
      )}

      <p className="mt-[10px] text-[12px] font-medium text-muted">{t('Sending a request sets the money aside from the balance. Once an admin pays it, the transaction ID shows here.')}</p>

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
          className={moneyButton}
        >
          {isSending ? t('Sending...') : t('Send the request')}
        </button>
        <button type="button" onClick={onCancel} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface">
          {t('Discard')}
        </button>
      </div>
    </div>
  );
}
