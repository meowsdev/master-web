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
import { roleLabelsFor } from '@/lib/role-labels';
import { apiErrorMessage } from '@/lib/api-error';
import { ReviewRow, commissionOf, digitsOnly } from './review-panel-parts';
import { useT } from '@/lib/i18n';

const KEYS_TO_REFRESH = ['partner-assigned-orders', 'admin-orders', 'my-orders-drawer', 'partner-wallet', 'expense-claims'];
const ROLE_LABEL = roleLabelsFor('PARTNER', 'SPECIALIST');




function sentCosts(request: PendingOrderStatusRequest): CostsAnswer {
  const items = request.expenseItems ?? [];
  return items.length > 0 ? { hasCosts: true, rows: toAmountRows(items) } : { hasCosts: false, rows: [EMPTY_AMOUNT_ROW] };
}
const costsKey = (costs: CostsAnswer) => (costs.hasCosts ? JSON.stringify(costsPayload(costs)) : '[]');

/*
 * An admin answering a cash Work Complete. Opened from the request bar's "Review it". Shows what the partner /
 * specialist sent (bill, tip, costs, what was done) and how often they were warned before. The admin calls the
 * client, corrects any figure, may mark "wrong information" (the requester gets a warning in Support), and approves: the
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

  const t = useT();
  const who = request.requestedByName || t(ROLE_LABEL[request.requestedByRole] ?? '') || t('Partner');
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
      toast.success(t('Approved, the order is complete'));
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error, t('It could not be approved'))),
  });
  const reject = useMutation({
    mutationFn: () => ordersService.rejectStatusRequest(request.id, rejectNote.trim()),
    onSuccess: () => {
      refresh();
      toast.success(t('The request was sent back'));
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error, t('The request could not be sent back'))),
  });
  const isBusy = approve.isPending || reject.isPending;

  return (
    <SidePanelShell title={t('Work Complete request')} onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        {t('Talk to the client and check the bill, the tip and the costs. Change them if they are wrong, then approve. The order completes, and the commission is taken, only once you approve.')}
      </p>
      {order.partner?.autoApproveRequests && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">{autoApproveText(request.createdAt)}</p>
      )}

      <div className="mt-[16px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
        <ReviewRow label={t('Sent by')} value={`${who} (${ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole})`} />
        <ReviewRow label={t('Warned before')} value={warnings > 0 ? `${warnings.toLocaleString('en-GB')} ${t(warnings === 1 ? 'time' : 'times')}` : t('Never')} />
        <p className="mt-[8px] text-ink">{t('What was done')}: &ldquo;{request.reason}&rdquo;</p>
        <p className="mt-[8px]">
          {who} {t('wrote: bill')} {formatTaka(sentBill)}
          {sentTip > 0 ? `, ${t('tip')} ${formatTaka(sentTip)}` : `, ${t('no tip')}`}
          {sentCostsTotal > 0 ? `, ${t('costs')} ${formatTaka(sentCostsTotal)}` : `, ${t('no costs')}`}
        </p>
      </div>
      {warnings >= 3 && (
        <p className="mt-[8px] rounded-[10px] bg-[#fdecec] px-[12px] py-[8px] text-[13px] font-medium text-[#d64545]">
          {who} {t('has given wrong information')} {warnings.toLocaleString('en-GB')} {t('time(s) before. Act on it if you need to.')}
        </p>
      )}

      <div className="mt-[12px] flex flex-col gap-[10px]">
        <div className="rounded-[10px] border border-line p-[10px]">
          <p className="text-[13px] font-semibold text-ink">{t('What did the job finish at?')}</p>
          <input
            inputMode="numeric"
            value={billText}
            onChange={(event) => setBillText(digitsOnly(event.target.value, 7))}
            aria-label={t('Bill amount')}
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none"
          />
          <p className={`mt-[6px] text-[12px] font-medium ${isBillOk ? 'text-muted' : 'text-[#d64545]'}`}>
            {t('The order’s bill was')} {formatTaka(order.totalPrice)}
            {advancePaid > 0 ? `; ${t('the client already paid')} ${formatTaka(advancePaid)} ${t('in the app')}${isBillOk ? '' : `, ${t('so it cannot be less than that')}`}` : ''}
          </p>
        </div>
        <div className="rounded-[10px] border border-line p-[10px]">
          <p className="text-[13px] font-semibold text-ink">{t('Tip (৳)')}</p>
          <input
            inputMode="numeric"
            value={tipText}
            onChange={(event) => setTipText(digitsOnly(event.target.value, 4))}
            aria-label={t('Tip amount')}
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none"
          />
          <p className="mt-[6px] text-[12px] font-medium text-muted">{t('The whole tip is')} {who}{t('’s, with no commission on it.')}</p>
        </div>
        <CostsQuestion value={costs} onChange={setCosts} maxTotal={bill} hint=". The commission is taken on what is left after the costs." />
      </div>

      <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
        <p className="font-semibold text-ink">{t('The amounts once you approve')}</p>
        <ReviewRow label={t('Bill')} value={formatTaka(bill)} />
        {advancePaid > 0 && <ReviewRow label={t('Already paid in the app (advance)')} value={`− ${formatTaka(advancePaid)}`} />}
        <ReviewRow label={t('Taken in cash')} value={formatTaka(cash)} />
        {costsTotal > 0 && <ReviewRow label={t('Cost of parts')} value={`− ${formatTaka(costsTotal)}`} />}
        <ReviewRow label={t('Platform commission rate')} value={`${percent.toLocaleString('en-GB', { maximumFractionDigits: 2 })}%`} />
        <ReviewRow label={t('The platform gets (added to the partner’s due)')} value={formatTaka(commission)} isStrong />
      </div>

      <label className="mt-[12px] flex cursor-pointer items-start gap-[10px] rounded-[10px] border border-line p-[10px]">
        <input type="checkbox" checked={isWrongInfo} onChange={(event) => setIsWrongInfo(event.target.checked)} className="mt-[3px] size-[16px] shrink-0 accent-[#d64545]" />
        <span className="text-[13px] font-medium text-ink">
          <span className="font-semibold">{t('Gave wrong information')}</span>
          <span className="block text-[12px] text-muted">{t('A warning goes to')} {who} {t('in Support, and their warning count goes up by 1.')}</span>
        </span>
      </label>

      {isEdited && (
        <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          {t('You changed the amounts')} {who} {t('wrote. Approving uses these new amounts, and the change is written in the status history.')}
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
            placeholder={t('Why send it back? They can fix it and send again.')}
            className="w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <div className="mt-[12px] flex justify-center gap-[10px]">
            <button type="button" onClick={() => setIsRejecting(false)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink hover:bg-surface">
              {t('Back')}
            </button>
            <button
              type="button"
              disabled={rejectNote.trim().length < 3 || isBusy}
              onClick={() => reject.mutate()}
              className="h-[40px] cursor-pointer rounded-[10px] bg-[#d64545] px-[20px] text-[14px] font-semibold text-white hover:bg-[#d64545]/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {reject.isPending ? '...' : t('Send back')}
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
            placeholder={t('Note (optional)')}
            className="mt-[16px] w-full resize-none rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <div className="mt-[16px] flex justify-center gap-[10px]">
            <button type="button" disabled={isBusy} onClick={() => setIsRejecting(true)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink hover:bg-surface">
              {t('Send back')}
            </button>
            <button
              type="button"
              disabled={isBusy || !isReady}
              onClick={() => approve.mutate()}
              className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
            >
              {approve.isPending ? 'Approving...' : isEdited ? t('Approve with changes') : t('Approve')}
            </button>
          </div>
        </>
      )}
    </SidePanelShell>
  );
}
