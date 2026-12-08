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
import { autoApproveText, CostsAnswer, CostsQuestion, costsPayload, CustomerPaidQuestion, isCostsReady, isPaidReady, PaidAnswer, paidPayload, paidText } from './CloseQuestions';

const KEYS_TO_REFRESH = ['provider-assigned-orders', 'admin-orders', 'my-orders-drawer'];
const ROLE_LABEL: Record<string, string> = { PROVIDER: 'Provider', TECHNICIAN: 'Technician' };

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
  if (request.customerPaid === null || request.customerPaid === undefined) return { paid: null, amount: '' };
  return { paid: request.customerPaid, amount: request.customerPaid ? String(Number(request.customerPaidAmount ?? 0)) : '' };
}
function sentCosts(request: PendingOrderStatusRequest): CostsAnswer {
  const items = request.expenseItems ?? [];
  return items.length > 0 ? { hasCosts: true, rows: toAmountRows(items) } : { hasCosts: false, rows: [EMPTY_AMOUNT_ROW] };
}
/** A fingerprint of the answer, to tell whether the admin changed anything. */
const answerKey = (paid: PaidAnswer, costs: CostsAnswer, isCancel: boolean) =>
  `${paid.paid}|${paid.paid ? Number(paid.amount) : ''}|${isCancel && paid.paid && costs.hasCosts ? JSON.stringify(costsPayload(costs)) : ''}`;

/*
 * An admin answering a provider's / technician's Hold or Cancel. Opened from the request bar's "রিভিউ করুন": nothing
 * is approved from the chat itself. Shows what was asked and why, and the money: whether the customer paid, how much,
 * the parts costs. The admin can correct any of it (e.g. the customer phoned to say they paid more) and sees the
 * commission change as they type; approving settles the corrected figures, and the change is written in the status
 * history. Or the admin sends it back (Reject) with a note the provider sees, and the provider asks again.
 */
export function StatusRequestReviewPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const request = order.statusRequests?.[0];
  if (!request) {
    return (
      <SidePanelShell title="অনুরোধ রিভিউ" onClose={onClose}>
        <p className="text-[14px] font-medium text-muted">কোনো অনুরোধ অপেক্ষায় নেই।</p>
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
  const who = request.requestedByName || ROLE_LABEL[request.requestedByRole] || 'Provider';
  const paidAmount = paid.paid ? Number(paid.amount) || 0 : 0;
  // Parts costs count only on a cancel the customer paid for.
  const withCosts = isCancel && paid.paid === true;
  const costsTotal = withCosts && costs.hasCosts ? sumAmountRows(costs.rows) : 0;
  const percent = Number(order.commissionRate ?? 10);
  // One approval settles both: the platform's percent of (paid - parts costs); the provider keeps the costs and the rest.
  const profit = Math.max(0, paidAmount - costsTotal);
  const commission = commissionOf(profit, percent);
  const advancePaid = Number(order.advancePaid ?? 0);
  const percentLabel = `${percent.toLocaleString('bn-BD-u-nu-latn', { maximumFractionDigits: 2 })}%`;

  const isEdited = answerKey(paid, costs, isCancel) !== answerKey(sentPaid(request), sentCosts(request), isCancel);
  // Left unanswered (a request from an older app): approved as before, nothing settled.
  const isAnswered = paid.paid !== null;
  const isCostsOver = withCosts && costsTotal > paidAmount;
  const isReady = !isAnswered || (isPaidReady(paid) && (!withCosts || isCostsReady(costs)) && !isCostsOver);
  const sentText = paidText(request.customerPaid, request.customerPaidAmount);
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
      toast.success('অনুমোদন দেওয়া হয়েছে');
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'অনুমোদন দেওয়া যায়নি')),
  });
  const reject = useMutation({
    mutationFn: () => ordersService.rejectStatusRequest(request.id, rejectNote.trim()),
    onSuccess: () => {
      refresh();
      toast.success('অনুরোধ ফেরত পাঠানো হয়েছে');
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'অনুরোধ ফেরত পাঠানো যায়নি')),
  });
  const isBusy = approve.isPending || reject.isPending;

  return (
    <SidePanelShell title={`${asked}-এর অনুরোধ`} onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        সব তথ্য দেখুন। টাকা বা খরচ ঠিক না থাকলে নিচে বদলে দিন, তারপর অনুমোদন দিন বা ফেরত পাঠান। অনুমোদন দিলে তবেই order {asked} হবে।
      </p>
      {order.provider?.autoApproveRequests && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">{autoApproveText(request.createdAt)}</p>
      )}

      <div className="mt-[16px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
        <Row label="কে চেয়েছেন" value={`${who} (${ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole})`} />
        <Row label="কী চেয়েছেন" value={asked} />
        <p className="mt-[8px] text-ink">কারণ: &ldquo;{request.reason}&rdquo;</p>
        {/* A hold's follow-up with the customer: it goes on the order when approved (the provider's to keep). */}
        {request.onHold && request.followUpAt && <p className="mt-[4px] font-semibold text-ink">ফলো-আপ: {formatFollowUpAt(request.followUpAt)}</p>}
        <p className="mt-[8px]">
          {who} লিখেছেন: {sentText ?? 'টাকার কথা বলা হয়নি (পুরনো অ্যাপ থেকে পাঠানো)'}
          {sentCostsTotal > 0 ? `, খরচ ${formatTaka(sentCostsTotal)}` : ''}
        </p>
      </div>

      <div className="mt-[12px] flex flex-col gap-[10px]">
        <CustomerPaidQuestion
          value={paid}
          onChange={setPaid}
          isCancel={isCancel}
          hint={isCancel ? 'কাস্টমার অন্য অ্যামাউন্ট বললে এখানে বদলে দিন। এই টাকার উপর কমিশন হিসাব হবে।' : 'Hold-এ শুধু লেখা থাকবে, কোনো টাকা কাটা হবে না।'}
        />
        {withCosts && <CostsQuestion value={costs} onChange={setCosts} maxTotal={paidAmount} hint="। খরচ বাদ দিয়ে বাকির উপর কমিশন হবে।" />}
      </div>

      {isCancel && (
        <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
          <p className="font-semibold text-ink">অনুমোদন দিলে যে হিসাব হবে</p>
          {paidAmount > 0 ? (
            <>
              <Row label="কাস্টমারের দেওয়া টাকা (নগদ)" value={formatTaka(paidAmount)} />
              {costsTotal > 0 && <Row label="পার্টসের খরচ" value={`− ${formatTaka(costsTotal)}`} />}
              {costsTotal > 0 && <Row label="বাকি (কমিশনের ভিত্তি)" value={formatTaka(profit)} />}
              <Row label="প্ল্যাটফর্মের কমিশন রেট" value={percentLabel} />
              <Row label="প্ল্যাটফর্ম পাবে (প্রোভাইডারের ওয়ালেট থেকে কাটবে)" value={formatTaka(commission)} isStrong />
              <Row label={costsTotal > 0 ? 'প্রোভাইডার পাবে (খরচ + বাকির ভাগ)' : 'প্রোভাইডার পাবে'} value={formatTaka(paidAmount - commission)} />
            </>
          ) : (
            <p className="mt-[6px]">{paid.paid === false ? 'কোনো কমিশন কাটা হবে না।' : 'টাকার উত্তর না দিলে কোনো হিসাব হবে না।'}</p>
          )}
        </div>
      )}

      {isEdited && isAnswered && (
        <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          আপনি {who}-এর লেখা হিসাব বদলেছেন। অনুমোদন দিলে এই নতুন হিসাবেই হবে, আর Status history-তে বদলটা লেখা থাকবে।
        </p>
      )}

      {isCancel && advancePaid > 0 && (
        <p className="mt-[12px] rounded-[10px] bg-[#fdecec] px-[12px] py-[8px] text-[13px] font-medium text-[#d64545]">
          কাস্টমার অ্যাপে অগ্রিম {formatTaka(advancePaid)} দিয়েছেন। Cancel করলে এই টাকা নিজে থেকে ফেরত যাবে না।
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
            placeholder="কেন ফেরত পাঠাচ্ছেন? (প্রোভাইডার দেখতে পাবে, ঠিক করে আবার পাঠাতে পারবে)"
            className="w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <div className="mt-[12px] flex justify-center gap-[10px]">
            <button type="button" onClick={() => setIsRejecting(false)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink hover:bg-surface">
              পেছনে
            </button>
            <button
              type="button"
              disabled={rejectNote.trim().length < 3 || isBusy}
              onClick={() => reject.mutate()}
              className="h-[40px] cursor-pointer rounded-[10px] bg-[#d64545] px-[20px] text-[14px] font-semibold text-white hover:bg-[#d64545]/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {reject.isPending ? '...' : 'ফেরত পাঠান'}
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
            placeholder="নোট (ঐচ্ছিক), যেমন: কাস্টমার ফোনে জানিয়েছেন ৳3000 দিয়েছেন"
            className="mt-[16px] w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <div className="mt-[16px] flex justify-center gap-[10px]">
            <button type="button" disabled={isBusy} onClick={() => setIsRejecting(true)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink hover:bg-surface">
              ফেরত পাঠান
            </button>
            <button
              type="button"
              disabled={isBusy || !isReady}
              onClick={() => approve.mutate()}
              className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
            >
              {approve.isPending ? 'অনুমোদন হচ্ছে...' : isEdited && isAnswered ? 'বদলে অনুমোদন দিন' : 'অনুমোদন দিন'}
            </button>
          </div>
        </>
      )}
    </SidePanelShell>
  );
}
