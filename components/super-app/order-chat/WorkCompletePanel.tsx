'use client';

import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { CompletionPaymentMode, orderCompletionService } from '@/services/order-completion.service';
import { Order } from '@/types/order.types';
import { useOrderRevision } from '@/hooks/useOrderRevision';
import { openRevision } from '@/lib/revision';
import { CostsAnswer, CostsQuestion, EMPTY_COSTS, costRowsFromQuote, costsPayload, isCostsReady } from '@/components/super-app/order-chat/CloseQuestions';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { isDigitalOrder } from '@/hooks/useOrderDelivery';
import { workExamples } from '@/lib/work-examples';
import { sumAmountRows } from '@/components/super-app/order-chat/AmountRowsEditor';
import { apiErrorMessage } from '@/lib/api-error';
import { useT } from '@/lib/i18n';

const OPTIONS: Array<{ mode: CompletionPaymentMode; title: string; hint: string }> = [
  { mode: 'ONLINE', title: 'Online payment', hint: 'A payment card goes to the client. The order completes when they press "Accept & Pay".' },
  { mode: 'CASH', title: 'Cash / offline', hint: 'Cash taken. Completes once an admin approves the figures.' },
];

/** Staff approve the figures themselves, so their cash completion closes the order on the spot. */
const STAFF_CASH_HINT = 'The cash has been taken. The order completes at once; nobody else has to approve it.';


/** The backend says no when the client never verified their number by OTP: they cannot pay in the app. */
const canPayOnline = (order: Order) => order.canPayOnline !== false;

/*
 * How the client pays. Online is greyed out (with the reason) for a client who has not verified their
 * number by OTP; the backend refuses it too.
 */
function PaymentModePicker({ order, value, onChange, isStaff = false }: { order: Order; value: CompletionPaymentMode; onChange: (mode: CompletionPaymentMode) => void; isStaff?: boolean }) {
  const t = useT();
  const isOnlineAllowed = canPayOnline(order);
  return (
    <>
      <div role="radiogroup" className="mt-[10px] flex flex-col gap-[10px]">
        {OPTIONS.map((option) => {
          const isDisabled = option.mode === 'ONLINE' && !isOnlineAllowed;
          return (
            <button
              key={option.mode}
              type="button"
              role="radio"
              aria-checked={value === option.mode}
              disabled={isDisabled}
              onClick={() => onChange(option.mode)}
              className={`w-full cursor-pointer rounded-[12px] border p-[14px] text-left disabled:cursor-not-allowed disabled:opacity-50 ${value === option.mode ? 'border-primary bg-secondary' : 'border-line'}`}
            >
              <span className="block text-[14px] font-semibold text-ink">{t(option.title)}</span>
              <span className="mt-[2px] block text-[12px] font-medium text-muted">{t(isStaff && option.mode === 'CASH' ? STAFF_CASH_HINT : option.hint)}</span>
            </button>
          );
        })}
      </div>
      {!isOnlineAllowed && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] p-[10px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
          {t('The client has not verified their number with an OTP yet, so online payment is off. Take cash.')}
        </p>
      )}
    </>
  );
}


/*
 * "Work done" as a right-hand panel: how the client pays and, for cash, whether they gave a tip.
 * All rules (status, who may complete, cash vs online) are enforced by the backend.
 */
export function WorkCompletePanel({ order, userId, onClose, isStaff = false }: { order: Order; userId: string; onClose: () => void; isStaff?: boolean }) {
  // A revision was already paid for: finishing it only closes the order again.
  if (openRevision(order)) return <RevisionDonePanel order={order} onClose={onClose} />;
  return <PaymentCompletePanel order={order} userId={userId} onClose={onClose} isStaff={isStaff} />;
}

/**
 * The costs list starts from the price the client accepted, so the same parts are never typed twice; the amounts
 * are empty, for the purchase price (owner, 2026-12-10). Untouched by the partner it follows the quote; the first
 * edit takes over.
 */
function useQuotedCosts(order: Order, userId: string) {
  const { quotes } = useOrderQuotes(order, userId);
  const [answer, setAnswer] = useState<CostsAnswer | null>(null);
  const accepted = quotes.find((quote) => quote.status === 'ACCEPTED') ?? null;
  const rows = useMemo(() => (accepted ? costRowsFromQuote(accepted.items) : []), [accepted]);
  const costs = answer ?? (rows.length > 0 ? { hasCosts: true, rows } : EMPTY_COSTS);
  return { costs, setCosts: setAnswer, hasQuotedRows: rows.length > 0 };
}

const MIN_REASON_LENGTH = 5;
/** The "what was done" note is at most this long (the backend keeps 500 characters of it). */
const MAX_NOTE_LENGTH = 500;

/**
 * The problem the client (or whoever placed the order) wrote when the order was made. The Work Complete note
 * starts from it (owner, 2026-12-10), so nothing is typed twice; the partner edits it, adds to it or cuts it down.
 */
export const orderProblemText = (order: Order) => (order.bookingDetail?.description ?? '').trim();

/*
 * "Revision Done": the re-work is finished. The partner / specialist writes why the order came back and
 * whether the first job's quality caused it. The warranty covers the service only, so extra charges approved
 * during the revision (parts, a bigger problem) are still due: then they also pick how the client pays.
 */
function RevisionDonePanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  const { finish } = useOrderRevision(order.id);
  const issue = openRevision(order)?.issueDescription;
  const dueAmount = Number(order.dueAmount);
  const isMoneyDue = dueAmount > 0;
  // Opens with what the client said when they sent it back; the partner corrects it to what was really wrong.
  const [reason, setReason] = useState(() => (issue ?? '').trim().slice(0, 1000));
  const [wasQualityIssue, setWasQualityIssue] = useState<boolean | null>(null);
  const [paymentMode, setPaymentMode] = useState<CompletionPaymentMode>(canPayOnline(order) ? 'ONLINE' : 'CASH');
  // Parts of the extra charges billed in this revision (the warranty work itself has no costs to claim).
  const [costs, setCosts] = useState(EMPTY_COSTS);

  const isReasonReady = reason.trim().length >= MIN_REASON_LENGTH;
  const isCostsAnswered = !isMoneyDue || isCostsReady(costs);
  const isReady = isReasonReady && wasQualityIssue !== null && isCostsAnswered;

  const submit = () => {
    if (!isReady || wasQualityIssue === null) return;
    const expenses = isMoneyDue ? costsPayload(costs) : undefined;
    finish.mutate(
      { reason: reason.trim(), wasQualityIssue, ...(isMoneyDue ? { paymentMode } : {}), ...(expenses ? { expenses } : {}) },
      { onSuccess: onClose },
    );
  };

  return (
    <SidePanelShell title={t('Finish the revision')} onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        {t('What the client reported')}: &ldquo;{issue}&rdquo;
      </p>

      <p className="mt-[20px] text-[15px] font-semibold text-ink">{t('Why did it come back for revision after the work was finished?')}</p>
      <textarea
        value={reason}
        onChange={(event) => setReason(event.target.value.slice(0, 1000))}
        rows={4}
        placeholder={t('e.g. the gas leak was missed, so it was not cooling')}
        className="mt-[10px] w-full resize-none rounded-[10px] border border-line p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      {issue && (
        <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
          {t('This was filled in from what the client wrote. Correct it and add or cut as needed.')}
        </p>
      )}

      <p className="mt-[16px] text-[15px] font-semibold text-ink">{t('Was there a quality problem with the first job?')}</p>
      <div className="mt-[10px] flex gap-[10px]">
        {[{ label: 'Yes, there was', value: true }, { label: 'No, another reason', value: false }].map((choice) => (
          <button
            key={choice.label}
            type="button"
            aria-pressed={wasQualityIssue === choice.value}
            onClick={() => setWasQualityIssue(choice.value)}
            className={`h-[40px] flex-1 cursor-pointer rounded-[10px] text-[14px] font-semibold ${wasQualityIssue === choice.value ? 'bg-primary text-white' : 'bg-surface text-ink'}`}
          >
            {t(choice.label)}
          </button>
        ))}
      </div>

      {isMoneyDue ? (
        <>
          <p className="mt-[20px] text-[13px] font-medium leading-relaxed text-muted">
            {t('An extra charge was added during the revision. Due')}: <span className="font-semibold text-ink">{formatTaka(dueAmount)}</span>
          </p>
          <p className="mt-[12px] text-[15px] font-semibold text-ink">{t('How will the client pay?')}</p>
          <PaymentModePicker order={order} value={paymentMode} onChange={setPaymentMode} />
          <div className="mt-[16px]">
            <CostsQuestion value={costs} onChange={setCosts} />
          </div>
        </>
      ) : (
        <p className="mt-[20px] text-[13px] font-medium leading-relaxed text-muted">
          {t('This is warranty work, so no new payment or commission is needed. If there are parts or a bigger problem, send an “Extra Charge” first.')}
        </p>
      )}

      <div className="mt-[24px] flex justify-center">
        <button
          type="button"
          disabled={!isReady || finish.isPending}
          onClick={submit}
          className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {finish.isPending ? t('Finishing...') : t('Revision done')}
        </button>
      </div>
      {!isReady && (
        <p className="mt-[10px] text-center text-[12px] font-medium text-muted">
          {t('Still needed')}: {[!isReasonReady && t('reason'), wasQualityIssue === null && t('quality'), !isCostsAnswered && t('extra costs')].filter(Boolean).join(', ')}
        </p>
      )}
    </SidePanelShell>
  );
}

/*
 * The first completion: how the client pays. Cash: the bill it was finished for (the order's bill, changeable),
 * the tip and the costs go to an admin, who checks them with the client; the order completes once approved.
 */
function PaymentCompletePanel({ order, userId, onClose, isStaff = false }: { order: Order; userId: string; onClose: () => void; isStaff?: boolean }) {
  const t = useT();
  const queryClient = useQueryClient();
  // Digital work: the whole payment is online and the finished work is handed over as a link (owner, 2026-12-12).
  const isDigital = isDigitalOrder(order);
  const [paymentMode, setPaymentMode] = useState<CompletionPaymentMode>(isDigital || canPayOnline(order) ? 'ONLINE' : 'CASH');
  const [deliveryLink, setDeliveryLink] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const orderBill = Number(order.totalPrice);
  const advancePaid = Number(order.advancePaid ?? 0);
  const [billText, setBillText] = useState(String(Math.round(orderBill)));
  const [hasCashTip, setHasCashTip] = useState(false);
  const [cashTip, setCashTip] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Like the cancel form: a note on what was done, then the job's parts / costs (written now, there is no later
  // "send costs"; a forgotten one is added by an admin). The admin approves the costs.
  // The note opens with the client's own problem text, which the partner then corrects to what was actually
  // done (owner, 2026-12-10): the field no longer blocks a finished job over typing the same thing again.
  const problem = orderProblemText(order);
  const [note, setNote] = useState(() => problem.slice(0, MAX_NOTE_LENGTH));
  const { costs, setCosts, hasQuotedRows } = useQuotedCosts(order, userId);
  const isCash = paymentMode === 'CASH';
  const bill = Number(billText);
  // The bill cannot go below what the client already paid in the app.
  const isBillReady = !isCash || (billText !== '' && bill >= advancePaid);
  const costsLimit = isCash ? bill : orderBill;
  const isNoteReady = note.trim().length >= 3;
  const isCostsOver = !isDigital && costs.hasCosts === true && sumAmountRows(costs.rows) > costsLimit;
  // A digital order cannot be finished without its link; the backend refuses it too.
  const isLinkReady = !isDigital || /^https?:\/\/\S+$/i.test(deliveryLink.trim());
  // Digital work has no parts to buy, so it is never asked for costs (owner, 2026-12-12).
  const isCostsAnswered = isDigital || isCostsReady(costs);
  const isReady = isNoteReady && isBillReady && isCostsAnswered && !isCostsOver && isLinkReady;

  const submit = async () => {
    if (!isReady) return;
    const reportedTip = paymentMode === 'CASH' && hasCashTip ? Number(cashTip) : 0;
    if (paymentMode === 'CASH' && hasCashTip && !(reportedTip > 0)) {
      toast.error(t('Write how much the tip was.'));
      return;
    }
    setIsSubmitting(true);
    try {
      await orderCompletionService.complete(
        order.id,
        paymentMode,
        reportedTip || undefined,
        isDigital ? undefined : costsPayload(costs),
        note.trim(),
        isCash ? bill : undefined,
        isDigital ? { link: deliveryLink.trim(), ...(deliveryNote.trim() ? { note: deliveryNote.trim() } : {}) } : undefined,
      );
      toast.success(
        !isCash
          ? t('A payment request was sent to the client.')
          : isStaff
            ? t('The order is complete.')
            : t('Sent for an admin to approve. The order completes once it is approved.'),
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['my-orders-drawer'] }),
        // The cash Work Complete now waits for an admin: the request bar and the status history show it.
        queryClient.invalidateQueries({ queryKey: ['order-status-requests', order.id] }),
        // The costs written here show on the order's costs card.
        queryClient.invalidateQueries({ queryKey: ['expense-claims'] }),
      ]);
      onClose();
    } catch (error) {
      toast.error(apiErrorMessage(error, t('Something went wrong completing the order.')));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title={t('Finish the work')} onClose={onClose}>
      <p className="text-[13px] font-medium text-muted">{t('Total bill')}: {formatTaka(order.totalPrice)} • {t('due')}: {formatTaka(order.dueAmount)}</p>

      {isDigital ? (
        <>
          <p className="mt-[20px] text-[15px] font-semibold text-ink">{t('Work file / drive link')}</p>
          <input
            value={deliveryLink}
            onChange={(event) => setDeliveryLink(event.target.value.slice(0, 500))}
            placeholder={t('https://drive.google.com/...')}
            aria-label={t('Work link')}
            className="mt-[10px] w-full rounded-[10px] border border-line p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <p className="mt-[16px] text-[15px] font-semibold text-ink">{t('What you did')}</p>
          <textarea
            value={deliveryNote}
            onChange={(event) => setDeliveryNote(event.target.value.slice(0, 500))}
            rows={5}
            placeholder={t('Write it as points\n- login page\n- admin panel')}
            aria-label={t('Work description')}
            className="mt-[10px] w-full resize-y rounded-[10px] border border-line p-[12px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
            {t('The client can read this description and see that the link has arrived; they just cannot open it until the payment is complete.')}
          </p>
          <p className="mt-[16px] rounded-[10px] bg-secondary/60 px-[12px] py-[10px] text-[12px] font-medium leading-relaxed text-ink">
            {t('Digital services are paid fully online. The order completes and the link opens when the client presses “Accept & Pay”.')}
          </p>
        </>
      ) : (
        <>
          <p className="mt-[20px] text-[15px] font-semibold text-ink">{t('How will the client pay?')}</p>
          <PaymentModePicker order={order} value={paymentMode} onChange={setPaymentMode} isStaff={isStaff} />
        </>
      )}

      {isCash && (
        <div className="mt-[16px] rounded-[12px] border border-line p-[14px]">
          <p className="text-[14px] font-semibold text-ink">{t('What did the work finish at?')}</p>
          <input
            inputMode="numeric"
            value={billText}
            onChange={(event) => setBillText(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 7))}
            aria-label={t('Bill amount')}
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[8px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
          />
          <p className={`mt-[6px] text-[12px] font-medium ${isBillReady ? 'text-muted' : 'text-[#d64545]'}`}>
            {isBillReady
              ? `${t('The order bill is')} ${formatTaka(orderBill)}. ${t('Change it if it was more or less; an admin will check it with the client.')}`
              : `${t('Write the bill (the client already paid')} ${formatTaka(advancePaid)} ${t('in the app, so it cannot be less).')}`}
            {isBillReady && advancePaid > 0 ? ` ${t('To take in cash')}: ${formatTaka(Math.max(0, bill - advancePaid))}` : ''}
          </p>
        </div>
      )}

      {isCash && (
        <div className="mt-[16px] rounded-[12px] border border-line p-[14px]">
          <p className="text-[14px] font-semibold text-ink">{t('Did the client give a tip?')}</p>
          <div className="mt-[10px] flex gap-[10px]">
            {[{ label: 'Yes', value: true }, { label: 'No', value: false }].map((choice) => (
              <button
                key={choice.label}
                type="button"
                aria-pressed={hasCashTip === choice.value}
                onClick={() => setHasCashTip(choice.value)}
                className={`h-[40px] flex-1 cursor-pointer rounded-[10px] text-[14px] font-semibold ${hasCashTip === choice.value ? 'bg-primary text-white' : 'bg-surface text-ink'}`}
              >
                {t(choice.label)}
              </button>
            ))}
          </div>
          {hasCashTip && (
            <input
              inputMode="numeric"
              value={cashTip}
              onChange={(event) => setCashTip(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4))}
              placeholder={t('How much was the tip? (৳)')}
              className="mt-[12px] w-full border-b border-ink/60 bg-transparent pb-[8px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
            />
          )}
        </div>
      )}

      <p className="mt-[20px] text-[15px] font-semibold text-ink">{t('What work was done?')}</p>
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value.slice(0, MAX_NOTE_LENGTH))}
        rows={3}
        placeholder={t(workExamples(order).workNote)}
        className="mt-[10px] w-full resize-none rounded-[10px] border border-line p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      {problem && (
        <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
          {t('This was filled in from what the client wrote. Correct it so it matches what was actually done.')}
        </p>
      )}

      {!isDigital && (
        <>
          <div className="mt-[16px]">
            <CostsQuestion value={costs} onChange={setCosts} maxTotal={costsLimit} isPurchasePrice={hasQuotedRows} />
          </div>
          <p className="mt-[8px] text-[12px] font-medium text-muted">{t('Costs can only be written now. To add anything later, contact an admin.')}</p>
        </>
      )}
      {isCash && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
          {t('Give correct information. An admin talks to the client and checks the bill, the tip and the costs; wrong information brings a warning.')}
        </p>
      )}

      <div className="mt-[28px] flex justify-center">
        <button type="button" onClick={submit} disabled={isSubmitting || !isReady} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
          {isSubmitting ? 'One moment...' : isCash ? t('Send for approval') : t('Confirm the work is done')}
        </button>
      </div>
      {!isReady && (
        <p className="mt-[10px] text-center text-[12px] font-medium text-muted">
          {t('Still needed')}: {[!isBillReady && t('bill'), !isLinkReady && t('work link'), !isNoteReady && t('what work was done'), !isCostsAnswered && t('extra costs')].filter(Boolean).join(', ') || t('the costs are more than the bill')}
        </p>
      )}
    </SidePanelShell>
  );
}
