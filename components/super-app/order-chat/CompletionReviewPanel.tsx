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

const KEYS_TO_REFRESH = ['provider-assigned-orders', 'admin-orders', 'my-orders-drawer', 'provider-wallet', 'expense-claims'];
const ROLE_LABEL: Record<string, string> = { PROVIDER: 'Provider', TECHNICIAN: 'Technician' };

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
 * An admin answering a cash Work Complete. Opened from the request bar's "রিভিউ করুন". Shows what the provider /
 * technician sent (bill, tip, costs, what was done) and how often they were warned before. The admin calls the
 * customer, corrects any figure, may mark "ভুল তথ্য" (the requester gets a warning in Support), and approves: the
 * order completes and the commission (percent of bill - costs) goes to the provider's due in one step. Or sends it back.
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

  const who = request.requestedByName || ROLE_LABEL[request.requestedByRole] || 'Provider';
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
      toast.success('অনুমোদন দেওয়া হয়েছে, অর্ডার সম্পন্ন হয়েছে');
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
    <SidePanelShell title="Work Complete-এর অনুরোধ" onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        কাস্টমারের সাথে কথা বলে বিল, টিপস আর খরচ মিলিয়ে দেখুন। ঠিক না থাকলে বদলে দিন, তারপর অনুমোদন দিন। অনুমোদন দিলে তবেই order সম্পন্ন হবে আর কমিশন কাটবে।
      </p>
      {order.provider?.autoApproveRequests && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">{autoApproveText(request.createdAt)}</p>
      )}

      <div className="mt-[16px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
        <Row label="কে পাঠিয়েছেন" value={`${who} (${ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole})`} />
        <Row label="আগে সতর্ক করা হয়েছে" value={warnings > 0 ? `${warnings.toLocaleString('bn-BD-u-nu-latn')} বার` : 'একবারও না'} />
        <p className="mt-[8px] text-ink">কী কাজ হয়েছে: &ldquo;{request.reason}&rdquo;</p>
        <p className="mt-[8px]">
          {who} লিখেছেন: বিল {formatTaka(sentBill)}
          {sentTip > 0 ? `, টিপস ${formatTaka(sentTip)}` : ', টিপস নেই'}
          {sentCostsTotal > 0 ? `, খরচ ${formatTaka(sentCostsTotal)}` : ', খরচ নেই'}
        </p>
      </div>
      {warnings >= 3 && (
        <p className="mt-[8px] rounded-[10px] bg-[#fdecec] px-[12px] py-[8px] text-[13px] font-medium text-[#d64545]">
          {who} আগে {warnings.toLocaleString('bn-BD-u-nu-latn')} বার ভুল তথ্য দিয়েছেন। প্রয়োজনে ব্যবস্থা নিন।
        </p>
      )}

      <div className="mt-[12px] flex flex-col gap-[10px]">
        <div className="rounded-[10px] border border-line p-[10px]">
          <p className="text-[13px] font-semibold text-ink">কত টাকায় কাজ শেষ হয়েছে?</p>
          <input
            inputMode="numeric"
            value={billText}
            onChange={(event) => setBillText(digitsOnly(event.target.value, 7))}
            aria-label="Bill amount"
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none"
          />
          <p className={`mt-[6px] text-[12px] font-medium ${isBillOk ? 'text-muted' : 'text-[#d64545]'}`}>
            অর্ডারের বিল ছিল {formatTaka(order.totalPrice)}
            {advancePaid > 0 ? `; কাস্টমার অ্যাপে ${formatTaka(advancePaid)} আগেই দিয়েছেন${isBillOk ? '' : ', এর কম হবে না'}` : ''}
          </p>
        </div>
        <div className="rounded-[10px] border border-line p-[10px]">
          <p className="text-[13px] font-semibold text-ink">টিপস (৳)</p>
          <input
            inputMode="numeric"
            value={tipText}
            onChange={(event) => setTipText(digitsOnly(event.target.value, 4))}
            aria-label="Tip amount"
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none"
          />
          <p className="mt-[6px] text-[12px] font-medium text-muted">টিপস পুরোটা {who}-এর, এর উপর কমিশন নেই।</p>
        </div>
        <CostsQuestion value={costs} onChange={setCosts} maxTotal={bill} hint="। খরচ বাদ দিয়ে বাকির উপর কমিশন হবে।" />
      </div>

      <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
        <p className="font-semibold text-ink">অনুমোদন দিলে যে হিসাব হবে</p>
        <Row label="বিল" value={formatTaka(bill)} />
        {advancePaid > 0 && <Row label="অ্যাপে আগে দেওয়া (অগ্রিম)" value={`− ${formatTaka(advancePaid)}`} />}
        <Row label="ক্যাশে নেওয়া" value={formatTaka(cash)} />
        {costsTotal > 0 && <Row label="পার্টসের খরচ" value={`− ${formatTaka(costsTotal)}`} />}
        <Row label="প্ল্যাটফর্মের কমিশন রেট" value={`${percent.toLocaleString('bn-BD-u-nu-latn', { maximumFractionDigits: 2 })}%`} />
        <Row label="প্ল্যাটফর্ম পাবে (প্রোভাইডারের Due-তে যোগ হবে)" value={formatTaka(commission)} isStrong />
      </div>

      <label className="mt-[12px] flex cursor-pointer items-start gap-[10px] rounded-[10px] border border-line p-[10px]">
        <input type="checkbox" checked={isWrongInfo} onChange={(event) => setIsWrongInfo(event.target.checked)} className="mt-[3px] size-[16px] shrink-0 accent-[#d64545]" />
        <span className="text-[13px] font-medium text-ink">
          <span className="font-semibold">ভুল তথ্য দিয়েছেন</span>
          <span className="block text-[12px] text-muted">{who}-কে Support-এ একটা সতর্কবার্তা যাবে, আর সতর্কতার সংখ্যা ১ বাড়বে।</span>
        </span>
      </label>

      {isEdited && (
        <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          আপনি {who}-এর লেখা হিসাব বদলেছেন। অনুমোদন দিলে এই নতুন হিসাবেই হবে, আর Status history-তে বদলটা লেখা থাকবে।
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
            placeholder="কেন ফেরত পাঠাচ্ছেন? (দেখতে পাবে, ঠিক করে আবার পাঠাতে পারবে)"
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
            placeholder="নোট (ঐচ্ছিক), যেমন: কাস্টমার ফোনে জানিয়েছেন ৳4500 দিয়েছেন"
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
              {approve.isPending ? 'অনুমোদন হচ্ছে...' : isEdited ? 'বদলে অনুমোদন দিন' : 'অনুমোদন দিন'}
            </button>
          </div>
        </>
      )}
    </SidePanelShell>
  );
}
