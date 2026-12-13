'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useExpenseClaims } from '@/hooks/useExpenseClaims';
import { ExpenseClaim } from '@/types/expense-claim.types';
import { Order, OrderStatus } from '@/types/order.types';
import { AmountRow, AmountRowsEditor, sumAmountRows, toAmountItems, toAmountRows } from './AmountRowsEditor';

/** Same rule as the backend (commissionAfterExpenses): the order's percent of the profit, (total - costs). */
const previewCommission = (total: number, percent: number, costs: number) => Math.round((Math.max(0, total - costs) * percent) / 100);

type Reviewer = 'ADMIN' | 'PARTNER';

/* Where this claim came from, so the reviewer knows what changed before it reached them. */
function ClaimContext({ claim, reviewer }: { claim: ExpenseClaim; reviewer: Reviewer }) {
  const history = claim.history ?? [];
  const first = history[0];
  const last = history[history.length - 1];
  const wasReturnedByAdmin = reviewer === 'PARTNER' && last?.action === 'ADMIN_RETURNED';

  return (
    <div className="mt-[10px] flex flex-col gap-[6px] text-[13px] font-medium text-muted">
      {wasReturnedByAdmin && (
        <p className="rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[#b7791f]">
          The admin sent it back{last.note ? `: “${last.note}”` : '.'} The amounts the admin suggested are filled in below.
        </p>
      )}
<<<<<<< Updated upstream
      {claim.isFromSpecialist && first && <p>স্পেশালিস্টের প্রথম দাবি: {formatTaka(first.total)}</p>}
      <p>এখনকার খরচ: {formatTaka(claim.claimedTotal)}</p>
      {reviewer === 'ADMIN' && claim.partnerNote && <p>পার্টনারের নোট: “{claim.partnerNote}”</p>}
=======
      {claim.isFromSpecialist && first && <p>The specialist’s first claim: {formatTaka(first.total)}</p>}
      <p>Costs now: {formatTaka(claim.claimedTotal)}</p>
      {reviewer === 'ADMIN' && claim.partnerNote && <p>Partner’s note: “{claim.partnerNote}”</p>}
>>>>>>> Stashed changes
    </div>
  );
}

function ReviewForm({ order, userId, claim, reviewer, onClose }: { order: Order; userId: string; claim: ExpenseClaim; reviewer: Reviewer; onClose: () => void }) {
  const [rows, setRows] = useState<AmountRow[]>(() => toAmountRows(claim.items));
  const [note, setNote] = useState('');
  const { approve, reject, partnerAccept, partnerReturn, approvedCosts: earlierCosts } = useExpenseClaims(order.id, userId);
  const isBusy = approve.isPending || reject.isPending || partnerAccept.isPending || partnerReturn.isPending;
  const isAdmin = reviewer === 'ADMIN';

  // A cancelled order's costs come out of the cash the client paid (the commission was taken on that), not
  // its bill: a custom order cancelled before its price was set has a bill of ৳0.
  const isCancelled = order.orderStatus === OrderStatus.CANCELLED;
  const total = isCancelled ? Number(order.cancelPaidAmount ?? 0) : Number(order.totalPrice);
<<<<<<< Updated upstream
  const totalLabel = isCancelled ? 'ক্লায়েন্টের দেওয়া টাকা (Cancel)' : 'অর্ডারের মোট বিল';
=======
  const totalLabel = isCancelled ? 'Money the client paid (Cancel)' : 'The order’s total bill';
>>>>>>> Stashed changes
  const commission = Number(order.adminCommission);
  // Orders from before per-partner rates have none on the page yet: they were all 10%.
  const percent = Number(order.commissionRate ?? 10);
  const costs = sumAmountRows(rows);
  // A revision's claim: the job's costs were approved before; the commission takes all of them out.
  const allCosts = earlierCosts + costs;
  const profit = Math.max(0, total - allCosts);
  const newCommission = previewCommission(total, percent, allCosts);
  const percentLabel = `${percent.toLocaleString('en-GB', { maximumFractionDigits: 2 })}%`;
  const trimmedNote = note.trim() || undefined;

  /** The amounts as typed, or null (with a message) when they cannot be sent. */
  const checkedItems = () => {
    const items = toAmountItems(rows);
    if (items.some((item) => item.label.length < 2)) {
      toast.error('Give every cost a name.');
      return null;
    }
    if (allCosts > total) {
<<<<<<< Updated upstream
      toast.error(isCancelled ? 'খরচ ক্লায়েন্টের দেওয়া টাকার বেশি হতে পারে না।' : 'খরচ অর্ডারের মোট বিলের বেশি হতে পারে না।');
=======
      toast.error(isCancelled ? 'The costs cannot be more than the money the client paid.' : 'The costs cannot be more than the order’s total bill.');
>>>>>>> Stashed changes
      return null;
    }
    return items;
  };

  const accept = () => {
    const items = checkedItems();
    if (!items) return;
    if (isAdmin) approve.mutate({ claimId: claim.id, items, note: trimmedNote }, { onSuccess: onClose });
    else partnerAccept.mutate({ claimId: claim.id, items, note: trimmedNote }, { onSuccess: onClose });
  };

  // The admin sends it back to the partner with the amounts as changed here; the partner sends it back to the specialist.
  const sendBack = () => {
    if (isAdmin) {
      const items = checkedItems();
      if (!items) return;
      reject.mutate({ claimId: claim.id, note: trimmedNote, items }, { onSuccess: onClose });
    } else {
      partnerReturn.mutate({ claimId: claim.id, note: trimmedNote }, { onSuccess: onClose });
    }
  };
  const canSendBack = isAdmin || Boolean(claim.isFromSpecialist);

  return (
    <>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        {isAdmin
<<<<<<< Updated upstream
          ? 'খরচ যাচাই করুন। দরকার হলে পরিমাণ কমান বা বাড়ান, তারপর অনুমোদন দিন, অথবা ঠিক করা অঙ্কসহ পার্টনারকে ফেরত পাঠান। মোট বিল থেকে অনুমোদিত খরচ বাদ দিয়ে কমিশন হিসাব হবে।'
          : 'খরচ যাচাই করুন। দরকার হলে পরিমাণ কমান বা বাড়ান, তারপর Accept করে এডমিনের কাছে পাঠান।'}
      </p>
      {isCancelled && (
        <p className="mt-[10px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          অর্ডারটি Cancel হয়েছে। ক্লায়েন্ট নগদ {formatTaka(total)} দিয়েছিলেন, কমিশন এই টাকার উপর কাটা হয়েছে। খরচ অনুমোদন দিলে (টাকা − খরচ)-এর উপর
          কমিশন নতুন করে হিসাব হবে, আর পার্থক্যটা পার্টনারের ওয়ালেটে ফেরত যাবে।
=======
          ? 'Check the costs. Lower or raise the amounts if you need to, then approve, or send them back to the partner with the corrected amounts. The commission is worked out on the total bill minus the approved costs.'
          : 'Check the costs. Lower or raise the amounts if you need to, then accept them and send them to an admin.'}
      </p>
      {isCancelled && (
        <p className="mt-[10px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          The order was cancelled. The client paid {formatTaka(total)} in cash and the commission was taken on that. Approving the costs works the commission
          out again on (money − costs), and the difference goes back into the partner’s wallet.
>>>>>>> Stashed changes
        </p>
      )}
      <ClaimContext claim={claim} reviewer={reviewer} />

      <AmountRowsEditor rows={rows} onChange={setRows} labelPlaceholder="What the cost was for" addLabel="Add a cost" maxRows={20} />

      {isAdmin ? (
        <div className="mt-[20px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
          <div className="flex justify-between"><span>{totalLabel}</span><span>{formatTaka(total)}</span></div>
          {earlierCosts > 0 && (
            <div className="mt-[6px] flex justify-between"><span>Costs approved earlier</span><span>− {formatTaka(earlierCosts)}</span></div>
          )}
          <div className="mt-[6px] flex justify-between"><span>{earlierCosts > 0 ? 'Costs this time (revision)' : 'Approved costs'}</span><span>− {formatTaka(costs)}</span></div>
          <div className="mt-[6px] flex justify-between"><span>Real profit (the commission base)</span><span>{formatTaka(profit)}</span></div>
          <div className="mt-[6px] flex justify-between"><span>The partner’s commission rate</span><span>{percentLabel}</span></div>
          <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink">
            <span>Commission</span><span>{formatTaka(commission)} → {formatTaka(newCommission)}</span>
          </div>
          <p className="mt-[6px] text-[12px]">
            {formatTaka(profit)} × {percentLabel} = {formatTaka(newCommission)}
          </p>
        </div>
      ) : (
        <div className="mt-[20px] rounded-[12px] border border-line bg-surface p-[14px]">
          <div className="flex justify-between text-[13px] font-medium text-muted"><span>{totalLabel}</span><span>{formatTaka(total)}</span></div>
          <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink"><span>Total costs</span><span>{formatTaka(costs)}</span></div>
        </div>
      )}

      <div className="mt-[16px] rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          maxLength={300}
<<<<<<< Updated upstream
          placeholder={isAdmin ? 'পার্টনারের জন্য নোট (ঐচ্ছিক)' : 'স্পেশালিস্ট বা এডমিনের জন্য নোট (ঐচ্ছিক)'}
=======
          placeholder={isAdmin ? 'Note for the partner (optional)' : 'Note for the specialist or the admin (optional)'}
>>>>>>> Stashed changes
          className={`${fieldControlClass} resize-none`}
        />
      </div>

      <div className="mt-[24px] flex flex-wrap justify-center gap-[10px]">
        {canSendBack && (
          <button type="button" disabled={isBusy} onClick={sendBack} className="cursor-pointer rounded-[8px] border border-chip bg-white px-[20px] py-[8px] text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50">
<<<<<<< Updated upstream
            {isAdmin ? 'পার্টনারকে ফেরত পাঠান' : 'স্পেশালিস্টকে ফেরত পাঠান'}
          </button>
        )}
        <button type="button" disabled={isBusy} onClick={accept} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
          {isAdmin ? (approve.isPending ? 'অনুমোদন হচ্ছে...' : 'অনুমোদন ও সাবমিট') : partnerAccept.isPending ? 'পাঠানো হচ্ছে...' : 'Accept করে এডমিনকে পাঠান'}
=======
            {isAdmin ? 'Send back to the partner' : 'Send back to the specialist'}
          </button>
        )}
        <button type="button" disabled={isBusy} onClick={accept} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
          {isAdmin ? (approve.isPending ? 'Approving...' : 'Approve and submit') : partnerAccept.isPending ? 'Sending...' : 'Accept and send to an admin'}
>>>>>>> Stashed changes
        </button>
      </div>
    </>
  );
}

/*
 * Reviewing job costs, for whoever holds them now:
 * - admin: costs that reached them; approve (the commission is worked out again) or send back to the partner;
 * - partner: costs the specialist sent, or the admin sent back; accept to the admin, or send back to the specialist.
 * Either may raise or lower each amount first.
 */
export function ExpenseReviewPanel({ order, userId, reviewer = 'ADMIN', onClose }: { order: Order; userId: string; reviewer?: Reviewer; onClose: () => void }) {
  const { claims } = useExpenseClaims(order.id, userId);
  const waiting = claims.find((claim) => claim.status === (reviewer === 'ADMIN' ? 'PENDING' : 'PARTNER_REVIEW'));

  return (
    <SidePanelShell title="Review costs" onClose={onClose}>
      {waiting ? (
        // A key per claim and step: a claim that comes back gets a fresh form with its new amounts.
        <ReviewForm key={`${waiting.id}-${(waiting.history ?? []).length}`} order={order} userId={userId} claim={waiting} reviewer={reviewer} onClose={onClose} />
      ) : (
        <p className="text-[14px] font-medium text-muted">No costs are waiting for a review.</p>
      )}
    </SidePanelShell>
  );
}
