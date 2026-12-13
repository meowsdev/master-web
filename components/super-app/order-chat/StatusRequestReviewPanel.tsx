'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { ordersService } from '@/services/orders.service';
import { Order, OrderStatus, PendingOrderStatusRequest } from '@/types/order.types';
import { formatFollowUpAt } from '@/lib/follow-up';
import { CompletionReview } from './CompletionReviewPanel';
import { EMPTY_AMOUNT_ROW, sumAmountRows, toAmountRows } from './AmountRowsEditor';
import { autoApproveText, CostsAnswer, CostsQuestion, costsPayload, ClientPaidQuestion, isCostsReady, isPaidReady, PaidAnswer, paidPayload, paidText } from './CloseQuestions';

const KEYS_TO_REFRESH = ['partner-assigned-orders', 'admin-orders', 'my-orders-drawer'];
const ROLE_LABEL: Record<string, string> = { PARTNER: 'Partner', SPECIALIST: 'Specialist' };

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** Same rule as the backend (commissionFor): the order's percent of the amount, rounded to the taka. */
const commissionOf = (amount: number, percent: number) => Math.round((amount * percent) / 100);

function Row({ label, value, isStrong = false }: { label: string; value: string; isStrong?: boolean }) {
  return (
    <div className={`flex justify-between gap-[12px] ${isStrong ? 'mt-[8px] border-t border-line pt-[8px] text-[15px] font-semibold text-ink' : 'mt-[6px]'}`}>
      <span>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

/** The requester's answer, as the form's starting values (the admin may change any of it). */
function sentPaid(request: PendingOrderStatusRequest): PaidAnswer {
  if (request.clientPaid === null || request.clientPaid === undefined) return { paid: null, amount: '' };
  return { paid: request.clientPaid, amount: request.clientPaid ? String(Number(request.clientPaidAmount ?? 0)) : '' };
}
function sentCosts(request: PendingOrderStatusRequest): CostsAnswer {
  const items = request.expenseItems ?? [];
  return items.length > 0 ? { hasCosts: true, rows: toAmountRows(items) } : { hasCosts: false, rows: [EMPTY_AMOUNT_ROW] };
}
/** A fingerprint of the answer, to tell whether the admin changed anything. */
const answerKey = (paid: PaidAnswer, costs: CostsAnswer, isCancel: boolean) =>
  `${paid.paid}|${paid.paid ? Number(paid.amount) : ''}|${isCancel && paid.paid && costs.hasCosts ? JSON.stringify(costsPayload(costs)) : ''}`;

/*
<<<<<<< Updated upstream
 * An admin answering a partner's / specialist's Hold or Cancel. Opened from the request bar's "রিভিউ করুন": nothing
=======
 * An admin answering a partner's / specialist's Hold or Cancel. Opened from the request bar's "Review it": nothing
>>>>>>> Stashed changes
 * is approved from the chat itself. Shows what was asked and why, and the money: whether the client paid, how much,
 * the parts costs. The admin can correct any of it (e.g. the client phoned to say they paid more) and sees the
 * commission change as they type; approving settles the corrected figures, and the change is written in the status
 * history. Or the admin sends it back (Reject) with a note the partner sees, and the partner asks again.
 */
export function StatusRequestReviewPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const request = order.statusRequests?.[0];
  if (!request) {
    return (
      <SidePanelShell title="Review request" onClose={onClose}>
        <p className="text-[14px] font-medium text-muted">No request is waiting.</p>
      </SidePanelShell>
    );
  }
  // Keyed: another request on the same order starts from its own answer.
  // A cash Work Complete has its own form: bill, tip, costs and the wrong-info warning.
  if (request.toStatus === OrderStatus.COMPLETED) return <CompletionReview key={request.id} order={order} request={request} onClose={onClose} />;
  return <RequestReview key={request.id} order={order} request={request} onClose={onClose} />;
}

function RequestReview({ order, request, onClose }: { order: Order; request: PendingOrderStatusRequest; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [paid, setPaid] = useState<PaidAnswer>(() => sentPaid(request));
  const [costs, setCosts] = useState<CostsAnswer>(() => sentCosts(request));

  const isCancel = !request.onHold;
  const asked = isCancel ? 'Cancel' : 'Hold';
  const who = request.requestedByName || ROLE_LABEL[request.requestedByRole] || 'Partner';
  const paidAmount = paid.paid ? Number(paid.amount) || 0 : 0;
  // Parts costs count only on a cancel the client paid for.
  const withCosts = isCancel && paid.paid === true;
  const costsTotal = withCosts && costs.hasCosts ? sumAmountRows(costs.rows) : 0;
  const percent = Number(order.commissionRate ?? 10);
  // One approval settles both: the platform's percent of (paid - parts costs); the partner keeps the costs and the rest.
  const profit = Math.max(0, paidAmount - costsTotal);
  const commission = commissionOf(profit, percent);
  const advancePaid = Number(order.advancePaid ?? 0);
  const percentLabel = `${percent.toLocaleString('en-GB', { maximumFractionDigits: 2 })}%`;

  const isEdited = answerKey(paid, costs, isCancel) !== answerKey(sentPaid(request), sentCosts(request), isCancel);
  // Left unanswered (a request from an older app): approved as before, nothing settled.
  const isAnswered = paid.paid !== null;
  const isCostsOver = withCosts && costsTotal > paidAmount;
  const isReady = !isAnswered || (isPaidReady(paid) && (!withCosts || isCostsReady(costs)) && !isCostsOver);
  const sentText = paidText(request.clientPaid, request.clientPaidAmount);
  const sentCostsTotal = (request.expenseItems ?? []).reduce((sum, item) => sum + Number(item.amount), 0);

  const refresh = () => {
    KEYS_TO_REFRESH.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    void queryClient.invalidateQueries({ queryKey: ['order-status-log', order.id] });
    void queryClient.invalidateQueries({ queryKey: ['order-status-requests', order.id] });
    void queryClient.invalidateQueries({ queryKey: ['expense-claims'] });
  };
  const approve = useMutation({
    mutationFn: () => {
      const note = adminNote.trim() || undefined;
      // Sent only when changed, so an untouched request is approved exactly as the requester wrote it.
      if (!isEdited || !isAnswered) return ordersService.approveStatusRequest(request.id, note ? { note } : undefined);
      return ordersService.approveStatusRequest(request.id, {
        ...paidPayload(paid),
        expenses: withCosts ? (costsPayload(costs) ?? []) : [],
        note,
      });
    },
    onSuccess: () => {
      refresh();
      toast.success('Approved');
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'It could not be approved')),
  });
  const reject = useMutation({
    mutationFn: () => ordersService.rejectStatusRequest(request.id, rejectNote.trim()),
    onSuccess: () => {
      refresh();
      toast.success('The request was sent back');
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The request could not be sent back')),
  });
  const isBusy = approve.isPending || reject.isPending;

  return (
    <SidePanelShell title={`${asked} request`} onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        Look at everything. If the money or the costs are wrong, change them below, then approve or send it back. The order becomes {asked} only once you approve.
      </p>
      {order.partner?.autoApproveRequests && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">{autoApproveText(request.createdAt)}</p>
      )}

      <div className="mt-[16px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
<<<<<<< Updated upstream
        <Row label="কে চেয়েছেন" value={`${who} (${ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole})`} />
        <Row label="কী চেয়েছেন" value={asked} />
        <p className="mt-[8px] text-ink">কারণ: &ldquo;{request.reason}&rdquo;</p>
        {/* A hold's follow-up with the client: it goes on the order when approved (the partner's to keep). */}
        {request.onHold && request.followUpAt && <p className="mt-[4px] font-semibold text-ink">ফলো-আপ: {formatFollowUpAt(request.followUpAt)}</p>}
=======
        <Row label="Asked by" value={`${who} (${ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole})`} />
        <Row label="What was asked" value={asked} />
        <p className="mt-[8px] text-ink">Reason: &ldquo;{request.reason}&rdquo;</p>
        {/* A hold's follow-up with the client: it goes on the order when approved (the partner's to keep). */}
        {request.onHold && request.followUpAt && <p className="mt-[4px] font-semibold text-ink">Follow-up: {formatFollowUpAt(request.followUpAt)}</p>}
>>>>>>> Stashed changes
        <p className="mt-[8px]">
          {who} wrote: {sentText ?? 'nothing was said about money (sent from an old app)'}
          {sentCostsTotal > 0 ? `, costs ${formatTaka(sentCostsTotal)}` : ''}
        </p>
      </div>

      <div className="mt-[12px] flex flex-col gap-[10px]">
        <ClientPaidQuestion
          value={paid}
          onChange={setPaid}
          isCancel={isCancel}
<<<<<<< Updated upstream
          hint={isCancel ? 'ক্লায়েন্ট অন্য অ্যামাউন্ট বললে এখানে বদলে দিন। এই টাকার উপর কমিশন হিসাব হবে।' : 'Hold-এ শুধু লেখা থাকবে, কোনো টাকা কাটা হবে না।'}
=======
          hint={isCancel ? 'If the client says a different amount, change it here. The commission is worked out on this money.' : 'On a Hold it is only recorded; no money is taken.'}
>>>>>>> Stashed changes
        />
        {withCosts && <CostsQuestion value={costs} onChange={setCosts} maxTotal={paidAmount} hint=". The commission is taken on what is left after the costs." />}
      </div>

      {isCancel && (
        <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
          <p className="font-semibold text-ink">The amounts once you approve</p>
          {paidAmount > 0 ? (
            <>
<<<<<<< Updated upstream
              <Row label="ক্লায়েন্টের দেওয়া টাকা (নগদ)" value={formatTaka(paidAmount)} />
              {costsTotal > 0 && <Row label="পার্টসের খরচ" value={`− ${formatTaka(costsTotal)}`} />}
              {costsTotal > 0 && <Row label="বাকি (কমিশনের ভিত্তি)" value={formatTaka(profit)} />}
              <Row label="প্ল্যাটফর্মের কমিশন রেট" value={percentLabel} />
              <Row label="প্ল্যাটফর্ম পাবে (পার্টনারের ওয়ালেট থেকে কাটবে)" value={formatTaka(commission)} isStrong />
              <Row label={costsTotal > 0 ? 'পার্টনার পাবে (খরচ + বাকির ভাগ)' : 'পার্টনার পাবে'} value={formatTaka(paidAmount - commission)} />
=======
              <Row label="Money the client paid (cash)" value={formatTaka(paidAmount)} />
              {costsTotal > 0 && <Row label="Cost of parts" value={`− ${formatTaka(costsTotal)}`} />}
              {costsTotal > 0 && <Row label="What is left (the commission base)" value={formatTaka(profit)} />}
              <Row label="Platform commission rate" value={percentLabel} />
              <Row label="The platform gets (taken from the partner’s wallet)" value={formatTaka(commission)} isStrong />
              <Row label={costsTotal > 0 ? 'The partner gets (costs + their share)' : 'The partner gets'} value={formatTaka(paidAmount - commission)} />
>>>>>>> Stashed changes
            </>
          ) : (
            <p className="mt-[6px]">{paid.paid === false ? 'No commission will be taken.' : 'Without an answer about the money there is nothing to work out.'}</p>
          )}
        </div>
      )}

      {isEdited && isAnswered && (
        <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          You changed the amounts {who} wrote. Approving uses these new amounts, and the change is written in the status history.
        </p>
      )}

      {isCancel && advancePaid > 0 && (
        <p className="mt-[12px] rounded-[10px] bg-[#fdecec] px-[12px] py-[8px] text-[13px] font-medium text-[#d64545]">
<<<<<<< Updated upstream
          ক্লায়েন্ট অ্যাপে অগ্রিম {formatTaka(advancePaid)} দিয়েছেন। Cancel করলে এই টাকা নিজে থেকে ফেরত যাবে না।
=======
          The client paid {formatTaka(advancePaid)} in advance in the app. Cancelling does not refund it on its own.
>>>>>>> Stashed changes
        </p>
      )}

      {isRejecting ? (
        <div className="mt-[20px]">
          <textarea
            autoFocus
            value={rejectNote}
            onChange={(event) => setRejectNote(event.target.value)}
            maxLength={500}
            rows={3}
<<<<<<< Updated upstream
            placeholder="কেন ফেরত পাঠাচ্ছেন? (পার্টনার দেখতে পাবে, ঠিক করে আবার পাঠাতে পারবে)"
=======
            placeholder="Why are you sending it back? (the partner will see it and can fix it and send again)"
>>>>>>> Stashed changes
            className="w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <div className="mt-[12px] flex justify-center gap-[10px]">
            <button type="button" onClick={() => setIsRejecting(false)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink hover:bg-surface">
              Back
            </button>
            <button
              type="button"
              disabled={rejectNote.trim().length < 3 || isBusy}
              onClick={() => reject.mutate()}
              className="h-[40px] cursor-pointer rounded-[10px] bg-[#d64545] px-[20px] text-[14px] font-semibold text-white hover:bg-[#d64545]/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {reject.isPending ? '...' : 'Send back'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <textarea
            value={adminNote}
            onChange={(event) => setAdminNote(event.target.value)}
            maxLength={300}
            rows={2}
<<<<<<< Updated upstream
            placeholder="নোট (ঐচ্ছিক), যেমন: ক্লায়েন্ট ফোনে জানিয়েছেন ৳3000 দিয়েছেন"
=======
            placeholder="Note (optional), e.g. the client said on the phone that they paid ৳3000"
>>>>>>> Stashed changes
            className="mt-[16px] w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <div className="mt-[16px] flex justify-center gap-[10px]">
            <button type="button" disabled={isBusy} onClick={() => setIsRejecting(true)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink hover:bg-surface">
              Send back
            </button>
            <button
              type="button"
              disabled={isBusy || !isReady}
              onClick={() => approve.mutate()}
              className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
            >
              {approve.isPending ? 'Approving...' : isEdited && isAnswered ? 'Approve with changes' : 'Approve'}
            </button>
          </div>
        </>
      )}
    </SidePanelShell>
  );
}
