'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { workExamples } from '@/lib/work-examples';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useExpenseClaims } from '@/hooks/useExpenseClaims';
import { ExpenseClaim } from '@/types/expense-claim.types';
import { Order, OrderStatus } from '@/types/order.types';
import { AmountRow, AmountRowsEditor, EMPTY_AMOUNT_ROW, sumAmountRows, toAmountItems, toAmountRows } from './AmountRowsEditor';

type ClaimViewer = 'PARTNER' | 'SPECIALIST' | 'ADMIN';

/*
 * Costs written outside the closing forms:
 * - specialist: costs the partner sent back, filled in with their amounts and the partner's note, to fix and send again;
 * - admin: a cost the partner forgot to write at Work Complete / Cancel (the partner asks an admin); approved at once.
 * The partner and the specialist write new costs only in the Work Complete, Revision Done or Cancel form.
 */
export function ExpenseClaimPanel({ order, userId, viewer = 'PARTNER', onClose }: { order: Order; userId: string; viewer?: ClaimViewer; onClose: () => void }) {
  const { claims } = useExpenseClaims(order.id, userId);
  const returned = viewer === 'SPECIALIST' ? claims.find((claim) => claim.status === 'RETURNED_TO_SPECIALIST') : undefined;
  // A key per claim: the form starts from the returned amounts, or empty for new costs.
  return (
    <SidePanelShell title="Parts / costs" onClose={onClose}>
      <ClaimForm key={returned?.id ?? 'new'} order={order} userId={userId} viewer={viewer} returned={returned} onClose={onClose} />
    </SidePanelShell>
  );
}

function ClaimForm({ order, userId, viewer, returned, onClose }: { order: Order; userId: string; viewer: ClaimViewer; returned?: ExpenseClaim; onClose: () => void }) {
  const [rows, setRows] = useState<AmountRow[]>(() => (returned ? toAmountRows(returned.items) : [EMPTY_AMOUNT_ROW]));
  const { submit, resubmit } = useExpenseClaims(order.id, userId);
  const total = sumAmountRows(rows);
  const isSending = submit.isPending || resubmit.isPending;
  const isSpecialist = viewer === 'SPECIALIST';
  const isAdmin = viewer === 'ADMIN';
  // A cancelled order's costs come out of the cash the client paid, not its bill.
  const isCancelled = order.orderStatus === OrderStatus.CANCELLED;
  const bill = isCancelled ? Number(order.cancelPaidAmount ?? 0) : Number(order.totalPrice);

  const send = () => {
    const items = toAmountItems(rows);
    if (items.some((item) => item.label.length < 2 || !(item.amount > 0))) {
      toast.error('Give every cost a name and a valid amount.');
      return;
    }
    if (returned) resubmit.mutate({ claimId: returned.id, items }, { onSuccess: onClose });
    else submit.mutate(items, { onSuccess: onClose });
  };

  return (
    <>
      {returned ? (
        <div className="rounded-[10px] bg-[#fff4e5] px-[12px] py-[10px] text-[13px] font-medium text-[#b7791f]">
<<<<<<< Updated upstream
          পার্টনার খরচের হিসাব ফেরত পাঠিয়েছে। অঙ্ক ঠিক করে আবার পাঠান।
          {returned.partnerNote && <span className="mt-[4px] block font-semibold">পার্টনারের নোট: “{returned.partnerNote}”</span>}
=======
          The partner sent the costs back. Fix the amounts and send them again.
          {returned.partnerNote && <span className="mt-[4px] block font-semibold">Partner’s note: “{returned.partnerNote}”</span>}
>>>>>>> Stashed changes
        </div>
      ) : (
        <p className="text-[13px] font-medium leading-relaxed text-muted">
          {isAdmin
<<<<<<< Updated upstream
            ? 'পার্টনার কাজ শেষের সময় যে খরচ লিখতে ভুলে গেছেন, সেটা এখানে যোগ করুন। যোগ করার সাথে সাথে অনুমোদন হবে, আর (টাকা − সব খরচ)-এর উপর কমিশন নতুন করে হিসাব হবে।'
            : isSpecialist
            ? 'এই কাজে কত টাকার পার্টস কিনেছেন বা অন্য কী খরচ হয়েছে লিখুন। প্রথমে পার্টনার দেখবে, তারপর এডমিন।'
            : 'এই কাজে কত টাকার পার্টস কিনেছেন বা অন্য কী খরচ হয়েছে লিখুন। এডমিন রিভিউ করে অনুমোদন দিলে মোট বিল থেকে এই খরচ বাদ দিয়ে কমিশন হিসাব হবে।'}
=======
            ? 'Add the costs the partner forgot to write at Work Complete. They are approved as soon as you add them, and the commission is worked out again on (money − all costs).'
            : isSpecialist
            ? 'Write what you spent on parts for this job, or any other cost. The partner sees it first, then an admin.'
            : 'Write what you spent on parts for this job, or any other cost. Once an admin reviews and approves it, the commission is worked out on the total bill minus these costs.'}
>>>>>>> Stashed changes
        </p>
      )}

      <AmountRowsEditor rows={rows} onChange={setRows} labelPlaceholder={workExamples(order).expense} addLabel="Add another cost" maxRows={20} />

      <div className="mt-[20px] rounded-[12px] border border-line bg-surface p-[14px]">
<<<<<<< Updated upstream
        <div className="flex justify-between text-[13px] font-medium text-muted"><span>{isCancelled ? 'ক্লায়েন্টের দেওয়া টাকা (Cancel)' : 'অর্ডারের মোট বিল'}</span><span>{formatTaka(bill)}</span></div>
        <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink"><span>মোট খরচ</span><span>{formatTaka(total)}</span></div>
=======
        <div className="flex justify-between text-[13px] font-medium text-muted"><span>{isCancelled ? 'Money the client paid (Cancel)' : 'The order’s total bill'}</span><span>{formatTaka(bill)}</span></div>
        <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink"><span>Total costs</span><span>{formatTaka(total)}</span></div>
>>>>>>> Stashed changes
      </div>

      <div className="mt-[28px] flex justify-center">
        <button type="button" onClick={send} disabled={isSending} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
<<<<<<< Updated upstream
          {isSending ? 'পাঠানো হচ্ছে...' : isAdmin ? 'যোগ ও অনুমোদন' : isSpecialist ? 'পার্টনারের কাছে পাঠান' : 'এডমিনের কাছে পাঠান'}
=======
          {isSending ? 'Sending...' : isAdmin ? 'Add and approve' : isSpecialist ? 'Send to the partner' : 'Send to an admin'}
>>>>>>> Stashed changes
        </button>
      </div>
    </>
  );
}
