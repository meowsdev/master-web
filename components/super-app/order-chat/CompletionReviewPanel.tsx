'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { ordersService } from '@/services/orders.service';
import { Order, OrderStatusRequestEntry, PendingOrderStatusRequest } from '@/types/order.types';
import { EMPTY_AMOUNT_ROW, sumAmountRows, toAmountRows } from './AmountRowsEditor';
import { autoApproveText, CostsAnswer, CostsQuestion, costsPayload, isCostsReady } from './CloseQuestions';

const KEYS_TO_REFRESH = ['partner-assigned-orders', 'admin-orders', 'my-orders-drawer', 'partner-wallet', 'expense-claims'];
const ROLE_LABEL: Record<string, string> = { PARTNER: 'Partner', SPECIALIST: 'Specialist' };

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** Same rule as the backend (commissionFor): the order's percent of the amount, rounded to the taka. */
const commissionOf = (amount: number, percent: number) => Math.round((amount * percent) / 100);
const digitsOnly = (text: string, max: number) => text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, max);

function Row({ label, value, isStrong = false }: { label: string; value: string; isStrong?: boolean }) {
  return (
    <div className={`flex justify-between gap-[12px] ${isStrong ? 'mt-[8px] border-t border-line pt-[8px] text-[15px] font-semibold text-ink' : 'mt-[6px]'}`}>
      <span>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

function sentCosts(request: PendingOrderStatusRequest): CostsAnswer {
  const items = request.expenseItems ?? [];
  return items.length > 0 ? { hasCosts: true, rows: toAmountRows(items) } : { hasCosts: false, rows: [EMPTY_AMOUNT_ROW] };
}
const costsKey = (costs: CostsAnswer) => (costs.hasCosts ? JSON.stringify(costsPayload(costs)) : '[]');

/*
<<<<<<< Updated upstream
 * An admin answering a cash Work Complete. Opened from the request bar's "রিভিউ করুন". Shows what the partner /
 * specialist sent (bill, tip, costs, what was done) and how often they were warned before. The admin calls the
 * client, corrects any figure, may mark "ভুল তথ্য" (the requester gets a warning in Support), and approves: the
=======
 * An admin answering a cash Work Complete. Opened from the request bar's "Review it". Shows what the partner /
 * specialist sent (bill, tip, costs, what was done) and how often they were warned before. The admin calls the
 * client, corrects any figure, may mark "wrong information" (the requester gets a warning in Support), and approves: the
>>>>>>> Stashed changes
 * order completes and the commission (percent of bill - costs) goes to the partner's due in one step. Or sends it back.
 */
export function CompletionReview({ order, request, onClose }: { order: Order; request: PendingOrderStatusRequest; onClose: () => void }) {
  const queryClient = useQueryClient();
  const sentBill = Number(request.billAmount ?? order.totalPrice);
  const sentTip = Number(request.tipAmount ?? 0);
  const [billText, setBillText] = useState(String(Math.round(sentBill)));
  const [tipText, setTipText] = useState(sentTip > 0 ? String(Math.round(sentTip)) : '0');
  const [costs, setCosts] = useState<CostsAnswer>(() => sentCosts(request));
  const [isWrongInfo, setIsWrongInfo] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');

  // How often this person was warned before (staff see it on the request list).
  const { data: requests = [] } = useQuery<OrderStatusRequestEntry[]>({
    queryKey: ['order-status-requests', order.id],
    queryFn: () => ordersService.getStatusRequests(order.id),
  });
  const warnings = requests.find((entry) => entry.id === request.id)?.requesterWarnings ?? 0;

  const who = request.requestedByName || ROLE_LABEL[request.requestedByRole] || 'Partner';
  const bill = Number(billText) || 0;
  const tip = Number(tipText) || 0;
  const advancePaid = Number(order.advancePaid ?? 0);
  const costsTotal = costs.hasCosts ? sumAmountRows(costs.rows) : 0;
  const percent = Number(order.commissionRate ?? 10);
  const commission = commissionOf(Math.max(0, bill - costsTotal), percent);
  const cash = Math.max(0, bill - advancePaid);
  const sentCostsTotal = (request.expenseItems ?? []).reduce((sum, item) => sum + Number(item.amount), 0);

  const isEdited = bill !== sentBill || tip !== sentTip || costsKey(costs) !== costsKey(sentCosts(request));
  const isBillOk = billText !== '' && bill >= advancePaid;
  const isCostsOver = costsTotal > bill;
  const isReady = isBillOk && isCostsReady(costs) && !isCostsOver;

  const refresh = () => {
    KEYS_TO_REFRESH.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    void queryClient.invalidateQueries({ queryKey: ['order-status-log', order.id] });
    void queryClient.invalidateQueries({ queryKey: ['order-status-requests', order.id] });
  };
  const approve = useMutation({
    mutationFn: () => {
      const note = adminNote.trim() || undefined;
      return ordersService.approveStatusRequest(request.id, {
        // Sent only when changed, so an untouched request is approved exactly as the requester wrote it.
        ...(isEdited ? { billAmount: bill, tipAmount: tip, expenses: costsPayload(costs) ?? [] } : {}),
        ...(isWrongInfo ? { flagWrongInfo: true } : {}),
        ...(note ? { note } : {}),
      });
    },
    onSuccess: () => {
      refresh();
      toast.success('Approved, the order is complete');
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
    <SidePanelShell title="Work Complete request" onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
<<<<<<< Updated upstream
        ক্লায়েন্টের সাথে কথা বলে বিল, টিপস আর খরচ মিলিয়ে দেখুন। ঠিক না থাকলে বদলে দিন, তারপর অনুমোদন দিন। অনুমোদন দিলে তবেই order সম্পন্ন হবে আর কমিশন কাটবে।
=======
        Talk to the client and check the bill, the tip and the costs. Change them if they are wrong, then approve. The order completes, and the commission is taken, only once you approve.
>>>>>>> Stashed changes
      </p>
      {order.partner?.autoApproveRequests && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">{autoApproveText(request.createdAt)}</p>
      )}

      <div className="mt-[16px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
        <Row label="Sent by" value={`${who} (${ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole})`} />
        <Row label="Warned before" value={warnings > 0 ? `${warnings.toLocaleString('en-GB')} time${warnings === 1 ? '' : 's'}` : 'Never'} />
        <p className="mt-[8px] text-ink">What was done: &ldquo;{request.reason}&rdquo;</p>
        <p className="mt-[8px]">
          {who} wrote: bill {formatTaka(sentBill)}
          {sentTip > 0 ? `, tip ${formatTaka(sentTip)}` : ', no tip'}
          {sentCostsTotal > 0 ? `, costs ${formatTaka(sentCostsTotal)}` : ', no costs'}
        </p>
      </div>
      {warnings >= 3 && (
        <p className="mt-[8px] rounded-[10px] bg-[#fdecec] px-[12px] py-[8px] text-[13px] font-medium text-[#d64545]">
          {who} has given wrong information {warnings.toLocaleString('en-GB')} time(s) before. Act on it if you need to.
        </p>
      )}

      <div className="mt-[12px] flex flex-col gap-[10px]">
        <div className="rounded-[10px] border border-line p-[10px]">
          <p className="text-[13px] font-semibold text-ink">What did the job finish at?</p>
          <input
            inputMode="numeric"
            value={billText}
            onChange={(event) => setBillText(digitsOnly(event.target.value, 7))}
            aria-label="Bill amount"
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none"
          />
          <p className={`mt-[6px] text-[12px] font-medium ${isBillOk ? 'text-muted' : 'text-[#d64545]'}`}>
<<<<<<< Updated upstream
            অর্ডারের বিল ছিল {formatTaka(order.totalPrice)}
            {advancePaid > 0 ? `; ক্লায়েন্ট অ্যাপে ${formatTaka(advancePaid)} আগেই দিয়েছেন${isBillOk ? '' : ', এর কম হবে না'}` : ''}
=======
            The order’s bill was {formatTaka(order.totalPrice)}
            {advancePaid > 0 ? `; the client already paid ${formatTaka(advancePaid)} in the app${isBillOk ? '' : ', so it cannot be less than that'}` : ''}
>>>>>>> Stashed changes
          </p>
        </div>
        <div className="rounded-[10px] border border-line p-[10px]">
          <p className="text-[13px] font-semibold text-ink">Tip (৳)</p>
          <input
            inputMode="numeric"
            value={tipText}
            onChange={(event) => setTipText(digitsOnly(event.target.value, 4))}
            aria-label="Tip amount"
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none"
          />
          <p className="mt-[6px] text-[12px] font-medium text-muted">The whole tip is {who}’s, with no commission on it.</p>
        </div>
        <CostsQuestion value={costs} onChange={setCosts} maxTotal={bill} hint=". The commission is taken on what is left after the costs." />
      </div>

      <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
<<<<<<< Updated upstream
        <p className="font-semibold text-ink">অনুমোদন দিলে যে হিসাব হবে</p>
        <Row label="বিল" value={formatTaka(bill)} />
        {advancePaid > 0 && <Row label="অ্যাপে আগে দেওয়া (অগ্রিম)" value={`− ${formatTaka(advancePaid)}`} />}
        <Row label="ক্যাশে নেওয়া" value={formatTaka(cash)} />
        {costsTotal > 0 && <Row label="পার্টসের খরচ" value={`− ${formatTaka(costsTotal)}`} />}
        <Row label="প্ল্যাটফর্মের কমিশন রেট" value={`${percent.toLocaleString('bn-BD-u-nu-latn', { maximumFractionDigits: 2 })}%`} />
        <Row label="প্ল্যাটফর্ম পাবে (পার্টনারের Due-তে যোগ হবে)" value={formatTaka(commission)} isStrong />
=======
        <p className="font-semibold text-ink">The amounts once you approve</p>
        <Row label="Bill" value={formatTaka(bill)} />
        {advancePaid > 0 && <Row label="Already paid in the app (advance)" value={`− ${formatTaka(advancePaid)}`} />}
        <Row label="Taken in cash" value={formatTaka(cash)} />
        {costsTotal > 0 && <Row label="Cost of parts" value={`− ${formatTaka(costsTotal)}`} />}
        <Row label="Platform commission rate" value={`${percent.toLocaleString('en-GB', { maximumFractionDigits: 2 })}%`} />
        <Row label="The platform gets (added to the partner’s due)" value={formatTaka(commission)} isStrong />
>>>>>>> Stashed changes
      </div>

      <label className="mt-[12px] flex cursor-pointer items-start gap-[10px] rounded-[10px] border border-line p-[10px]">
        <input type="checkbox" checked={isWrongInfo} onChange={(event) => setIsWrongInfo(event.target.checked)} className="mt-[3px] size-[16px] shrink-0 accent-[#d64545]" />
        <span className="text-[13px] font-medium text-ink">
          <span className="font-semibold">Gave wrong information</span>
          <span className="block text-[12px] text-muted">A warning goes to {who} in Support, and their warning count goes up by 1.</span>
        </span>
      </label>

      {isEdited && (
        <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          You changed the amounts {who} wrote. Approving uses these new amounts, and the change is written in the status history.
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
            placeholder="Why are you sending it back? (they will see it and can fix it and send again)"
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
            placeholder="নোট (ঐচ্ছিক), যেমন: ক্লায়েন্ট ফোনে জানিয়েছেন ৳4500 দিয়েছেন"
=======
            placeholder="Note (optional), e.g. the client said on the phone that they paid ৳4500"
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
              {approve.isPending ? 'Approving...' : isEdited ? 'Approve with changes' : 'Approve'}
            </button>
          </div>
        </>
      )}
    </SidePanelShell>
  );
}
