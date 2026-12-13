'use client';

import { useState } from 'react';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useAdminWithdrawals } from '@/hooks/useWithdrawals';
import { Fact, Section, formatDate } from '../member/MemberParts';
import { PAYOUT_METHOD_LABEL, WITHDRAWAL_STATUS_CLASS, WITHDRAWAL_STATUS_LABEL } from '../../partner/earnings/withdrawal-labels';
import { partnerDisplayName } from './WithdrawalsSidebar';

import { LoadingState } from '@/components/ui/BrandLoader';
const inputClass = 'h-[40px] w-full rounded-[8px] border border-line bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const primaryButton = 'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';
const dangerButton = 'h-[40px] cursor-pointer rounded-[10px] border border-[#d64545] px-[16px] text-[14px] font-semibold text-[#d64545] hover:bg-[#fdecec] disabled:cursor-not-allowed disabled:opacity-60';

/*
 * One withdrawal request. The admin sends the money by bKash / Nagad / bank outside the app, then marks it paid
 * with that transaction id; or rejects it with a reason, and the amount goes back to the partner's balance.
 */
export function WithdrawalPanel({ adminId, withdrawalId, onClose }: { adminId: string; withdrawalId: string; onClose: () => void }) {
  const { list, markPaid, reject } = useAdminWithdrawals(adminId);
  const [mode, setMode] = useState<'idle' | 'pay' | 'reject'>('idle');
  const [transactionRef, setTransactionRef] = useState('');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const item = list.data?.find((row) => row.id === withdrawalId);

  if (!item) {
    return (
      <SidePanelShell title="Withdrawal request" onClose={onClose}>
        {list.isLoading ? <LoadingState /> : <p className="text-[14px] font-medium text-muted">The request was not found.</p>}
      </SidePanelShell>
    );
  }

  const isPending = item.status === 'PENDING';
  const isBusy = markPaid.isPending || reject.isPending;

  return (
    <SidePanelShell title="Withdrawal request" onClose={onClose}>
      <div className="mb-[16px] flex items-center justify-between gap-[12px] rounded-[14px] bg-secondary p-[16px]">
        <span className="flex flex-col">
          <span className="text-[13px] font-semibold text-ink">{partnerDisplayName(item.partner)}</span>
          <span className="text-[26px] font-semibold tracking-[-0.5px] text-ink">{formatTaka(item.amount)}</span>
        </span>
        <span className={`rounded-full px-[10px] py-[2px] text-[12px] font-semibold ${WITHDRAWAL_STATUS_CLASS[item.status]}`}>{WITHDRAWAL_STATUS_LABEL[item.status]}</span>
      </div>

      <Section title="Where to send it">
        <Fact label="Method">{PAYOUT_METHOD_LABEL[item.method]}</Fact>
        {item.bankName && <Fact label="Bank">{item.bankName}</Fact>}
        {item.branchName && <Fact label="Branch">{item.branchName}</Fact>}
        <Fact label={item.method === 'BANK' ? 'Account number' : 'Number'}>
          <span className="select-all font-semibold">{item.accountNumber}</span>
        </Fact>
        <Fact label="Account name">{item.accountName}</Fact>
      </Section>

<<<<<<< Updated upstream
      <Section title="পার্টনার">
        {item.partner && <Fact label="ফোন">{item.partner.user.mobileNumber}</Fact>}
        {item.partner && <Fact label="বর্তমান ব্যালেন্স">{formatTaka(item.partner.walletBalance)}</Fact>}
        <Fact label="রিকোয়েস্টের সময়">{formatDate(item.createdAt)}</Fact>
        {item.reviewedAt && <Fact label="উত্তরের সময়">{formatDate(item.reviewedAt)}</Fact>}
        {item.transactionRef && <Fact label="ট্রানজেকশন আইডি">{item.transactionRef}</Fact>}
        {item.reviewNote && <Fact label={item.status === 'REJECTED' ? 'রিজেক্টের কারণ' : 'নোট'}>{item.reviewNote}</Fact>}
=======
      <Section title="Partner">
        {item.partner && <Fact label="Phone">{item.partner.user.mobileNumber}</Fact>}
        {item.partner && <Fact label="Current balance">{formatTaka(item.partner.walletBalance)}</Fact>}
        <Fact label="Requested at">{formatDate(item.createdAt)}</Fact>
        {item.reviewedAt && <Fact label="Answered at">{formatDate(item.reviewedAt)}</Fact>}
        {item.transactionRef && <Fact label="Transaction ID">{item.transactionRef}</Fact>}
        {item.reviewNote && <Fact label={item.status === 'REJECTED' ? 'Reason for rejection' : 'Note'}>{item.reviewNote}</Fact>}
>>>>>>> Stashed changes
      </Section>

      {isPending && mode === 'idle' && (
        <div className="mt-[16px] flex gap-[8px]">
          <button type="button" onClick={() => setMode('pay')} className={primaryButton}>
            I have sent it, mark it Paid
          </button>
          <button type="button" onClick={() => setMode('reject')} className={dangerButton}>
            Reject
          </button>
        </div>
      )}

      {isPending && mode === 'pay' && (
        <div className="mt-[16px]">
          <p className="mb-[8px] text-[13px] font-medium text-muted">
            First send {formatTaka(item.amount)} by {PAYOUT_METHOD_LABEL[item.method]}, then write that transaction ID. The partner can see it.
          </p>
          <input value={transactionRef} onChange={(event) => setTransactionRef(event.target.value)} maxLength={100} placeholder="Transaction ID" className={inputClass} aria-label="Transaction id" />
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Note (optional)" className={`${inputClass} mt-[8px]`} aria-label="Note" />
          <div className="mt-[10px] flex gap-[8px]">
            <button
              type="button"
              disabled={!transactionRef.trim() || isBusy}
              onClick={() => markPaid.mutate({ id: item.id, transactionRef: transactionRef.trim(), note }, { onSuccess: () => setMode('idle') })}
              className={primaryButton}
            >
              {markPaid.isPending ? 'Saving...' : 'Save it as Paid'}
            </button>
            <button type="button" onClick={() => setMode('idle')} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface">
              Discard
            </button>
          </div>
        </div>
      )}

      {isPending && mode === 'reject' && (
        <div className="mt-[16px]">
          <p className="mb-[8px] text-[13px] font-medium text-muted">The money goes back into the partner&apos;s balance. The partner can see the reason.</p>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Reason, for example: the number is wrong"
            className="w-full rounded-[8px] border border-line bg-white p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
            aria-label="Reason"
          />
          <div className="mt-[10px] flex gap-[8px]">
            <button
              type="button"
              disabled={!reason.trim() || isBusy}
              onClick={() => reject.mutate({ id: item.id, reason: reason.trim() }, { onSuccess: () => setMode('idle') })}
              className={dangerButton}
            >
              {reject.isPending ? 'Rejecting...' : 'Reject it'}
            </button>
            <button type="button" onClick={() => setMode('idle')} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface">
              Discard
            </button>
          </div>
        </div>
      )}
    </SidePanelShell>
  );
}
