'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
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
import { roleLabelsFor } from '@/lib/role-labels';
import { apiErrorMessage } from '@/lib/api-error';
import { ReviewRow, commissionOf } from './review-panel-parts';

const KEYS_TO_REFRESH = ['partner-assigned-orders', 'admin-orders', 'my-orders-drawer'];
const ROLE_LABEL = roleLabelsFor('PARTNER', 'SPECIALIST');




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
 * An admin answering a partner's / specialist's Hold or Cancel. Opened from the request bar's "Review it": nothing
 * is approved from the chat itself. Shows what was asked and why, and the money: whether the client paid, how much,
 * the parts costs. The admin can correct any of it (e.g. the client phoned to say they paid more) and sees the
 * commission change as they type; approving settles the corrected figures, and the change is written in the status
 * history. Or the admin sends it back (Reject) with a note the partner sees, and the partner asks again.
 */
export function StatusRequestReviewPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  const request = order.statusRequests?.[0];
  if (!request) {
    return (
      <SidePanelShell title={t('Review request')} onClose={onClose}>
        <p className="text-[14px] font-medium text-muted">{t('No request is waiting.')}</p>
      </SidePanelShell>
    );
  }
  // Keyed: another request on the same order starts from its own answer.
  // A cash Work Complete has its own form: bill, tip, costs and the wrong-info warning.
  if (request.toStatus === OrderStatus.COMPLETED) return <CompletionReview key={request.id} order={order} request={request} onClose={onClose} />;
  return <RequestReview key={request.id} order={order} request={request} onClose={onClose} />;
}

function RequestReview({ order, request, onClose }: { order: Order; request: PendingOrderStatusRequest; onClose: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [paid, setPaid] = useState<PaidAnswer>(() => sentPaid(request));
  const [costs, setCosts] = useState<CostsAnswer>(() => sentCosts(request));

  const isCancel = !request.onHold;
  const asked = isCancel ? t('Cancel') : t('Hold');
  const who = request.requestedByName || t(ROLE_LABEL[request.requestedByRole] ?? '') || t('Partner');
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
      toast.success(t('Approved'));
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
    <SidePanelShell title={`${asked} ${t('request')}`} onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        {t('Look at everything. If the money or the costs are wrong, change them below, then approve or send it back. The order becomes')} {asked} {t('only once you approve.')}
      </p>
      {order.partner?.autoApproveRequests && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">{autoApproveText(request.createdAt)}</p>
      )}

      <div className="mt-[16px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
        <ReviewRow label={t('Asked by')} value={`${who} (${ROLE_LABEL[request.requestedByRole] ?? request.requestedByRole})`} />
        <ReviewRow label={t('What was asked')} value={asked} />
        <p className="mt-[8px] text-ink">{t('Reason')}: &ldquo;{request.reason}&rdquo;</p>
        {/* A hold's follow-up with the client: it goes on the order when approved (the partner's to keep). */}
        {request.onHold && request.followUpAt && <p className="mt-[4px] font-semibold text-ink">{t('Follow-up')}: {formatFollowUpAt(request.followUpAt)}</p>}
        <p className="mt-[8px]">
          {who} {t('wrote')}: {sentText ?? t('nothing was said about money (sent from an old app)')}
          {sentCostsTotal > 0 ? `, ${t('costs')} ${formatTaka(sentCostsTotal)}` : ''}
        </p>
      </div>

      <div className="mt-[12px] flex flex-col gap-[10px]">
        <ClientPaidQuestion
          value={paid}
          onChange={setPaid}
          isCancel={isCancel}
          hint={isCancel ? t('If the client says a different amount, change it here. The commission is worked out on this money.') : t('On a Hold it is only recorded; no money is taken.')}
        />
        {withCosts && <CostsQuestion value={costs} onChange={setCosts} maxTotal={paidAmount} hint=". The commission is taken on what is left after the costs." />}
      </div>

      {isCancel && (
        <div className="mt-[12px] rounded-[12px] border border-line bg-surface p-[14px] text-[13px] font-medium text-muted">
          <p className="font-semibold text-ink">{t('The amounts once you approve')}</p>
          {paidAmount > 0 ? (
            <>
              <ReviewRow label={t('Money the client paid (cash)')} value={formatTaka(paidAmount)} />
              {costsTotal > 0 && <ReviewRow label={t('Cost of parts')} value={`− ${formatTaka(costsTotal)}`} />}
              {costsTotal > 0 && <ReviewRow label={t('What is left (the commission base)')} value={formatTaka(profit)} />}
              <ReviewRow label={t('Platform commission rate')} value={percentLabel} />
              <ReviewRow label={t('The platform gets (taken from the partner’s wallet)')} value={formatTaka(commission)} isStrong />
              <ReviewRow label={costsTotal > 0 ? t('The partner gets (costs + their share)') : t('The partner gets')} value={formatTaka(paidAmount - commission)} />
            </>
          ) : (
            <p className="mt-[6px]">{t(paid.paid === false ? 'No commission will be taken.' : 'Without an answer about the money there is nothing to work out.')}</p>
          )}
        </div>
      )}

      {isEdited && isAnswered && (
        <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          {t('You changed the amounts')} {who} {t('wrote. Approving uses these new amounts, and the change is written in the status history.')}
        </p>
      )}

      {isCancel && advancePaid > 0 && (
        <p className="mt-[12px] rounded-[10px] bg-[#fdecec] px-[12px] py-[8px] text-[13px] font-medium text-[#d64545]">
          {t('The client paid')} {formatTaka(advancePaid)} {t('in advance in the app. Cancelling does not refund it on its own.')}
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
              {approve.isPending ? 'Approving...' : isEdited && isAnswered ? t('Approve with changes') : t('Approve')}
            </button>
          </div>
        </>
      )}
    </SidePanelShell>
  );
}
