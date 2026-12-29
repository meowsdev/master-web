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
import { CostsAnswer, CostsQuestion, EMPTY_COSTS, YesNo, costRowsFromQuote, costsPayload, isCostsReady } from '@/components/super-app/order-chat/CloseQuestions';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { isDigitalOrder } from '@/hooks/useOrderDelivery';
import { workExamples } from '@/lib/work-examples';
import { sumAmountRows } from '@/components/super-app/order-chat/AmountRowsEditor';
import { apiErrorMessage } from '@/lib/api-error';
import { useT } from '@/lib/i18n';

const OPTIONS: Array<{ mode: CompletionPaymentMode; title: string; hint: string }> = [
  { mode: 'ONLINE', title: 'Online payment', hint: 'The client pays in the app.' },
  { mode: 'CASH', title: 'Cash', hint: 'Cash taken; an admin approves it.' },
];

/** Staff approve the figures themselves, so their cash completion closes the order on the spot. */
const STAFF_CASH_HINT = 'Cash taken; completes at once.';

/*
 * One type scale for the whole form (CLAUDE.md, "Reading order and grouping"): a quiet section heading, the one
 * line that carries each question, and everything else small and grey. The form was a single stack of 15px
 * headings and long grey paragraphs, where nothing read as the main thing (owner, 2026-12-29).
 */
const sectionTitle = 'text-[13px] font-semibold uppercase tracking-[0.5px] text-muted';
const questionText = 'text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink';
const hintText = 'text-[13px] font-normal leading-relaxed text-muted';
const fieldClass = 'w-full rounded-[10px] border border-line p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary';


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
        <p className="mt-[8px] rounded-[10px] bg-warning-soft p-[10px] text-[13px] font-medium leading-relaxed text-warning">
          {t('Their number is not OTP-verified, so take cash.')}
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
  /*
   * One description box on a digital order (owner, 2026-12-29): the delivery note and the "work done" note were
   * two fields asking the same question. The delivery box is the one that stays -- it is what the client reads on
   * the delivery card -- and its text is sent as both.
   */
  const workText = isDigital ? deliveryNote : note;
  const isNoteReady = workText.trim().length >= 3;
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
        workText.trim(),
        isCash ? bill : undefined,
        isDigital ? { link: deliveryLink.trim(), note: deliveryNote.trim() } : undefined,
      );
      toast.success(
        // Digital work with nothing left to pay now waits for the client to accept it, not to pay (owner, 2026-12-29).
        isDigital && Number(order.dueAmount) <= 0
          ? t('The work was sent. The client accepts it from the chat.')
          : !isCash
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
      {/* The two figures the whole form is about, in one panel cut by a hairline: no card each (CLAUDE.md). */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line">
        <Figure label={t('Bill')} value={formatTaka(order.totalPrice)} />
        <Figure label={t('Due')} value={formatTaka(order.dueAmount)} />
      </div>

      {isDigital ? (
        <section className="mt-[24px] flex flex-col gap-[10px]">
          <h4 className={sectionTitle}>{t('Delivery')}</h4>
          <input
            value={deliveryLink}
            onChange={(event) => setDeliveryLink(event.target.value.slice(0, 500))}
            placeholder={t('https://drive.google.com/...')}
            aria-label={t('Work link')}
            className={fieldClass}
          />
          <textarea
            value={deliveryNote}
            onChange={(event) => setDeliveryNote(event.target.value.slice(0, 500))}
            rows={4}
            placeholder={t('What you did\n- login page\n- admin panel')}
            aria-label={t('Work description')}
            className={`resize-y leading-relaxed ${fieldClass}`}
          />
        </section>
      ) : (
        <section className="mt-[24px] flex flex-col gap-[10px]">
          <h4 className={sectionTitle}>{t('Payment')}</h4>
          <PaymentModePicker order={order} value={paymentMode} onChange={setPaymentMode} isStaff={isStaff} />
        </section>
      )}

      {isCash && (
        <section className="mt-[24px] flex flex-col gap-[10px]">
          <h4 className={sectionTitle}>{t('Bill and tip')}</h4>

          <label className="flex flex-col gap-[8px]">
            <span className={questionText}>{t('What did the work finish at?')}</span>
            <input
              inputMode="numeric"
              value={billText}
              onChange={(event) => setBillText(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 7))}
              aria-label={t('Bill amount')}
              className={fieldClass}
            />
          </label>
          <p className={isBillReady ? hintText : 'text-[13px] font-medium leading-relaxed text-danger'}>
            {isBillReady
              ? `${t('Quoted')} ${formatTaka(orderBill)}${advancePaid > 0 ? ` · ${t('to take in cash')} ${formatTaka(Math.max(0, bill - advancePaid))}` : ''}`
              : `${t('Cannot be less than the')} ${formatTaka(advancePaid)} ${t('already paid')}`}
          </p>

          <div className="mt-[6px] flex flex-col gap-[2px]">
            <p className={questionText}>{t('Did the client give a tip?')}</p>
            <YesNo value={hasCashTip} onChange={setHasCashTip} />
            {hasCashTip && (
              <input
                inputMode="numeric"
                value={cashTip}
                onChange={(event) => setCashTip(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4))}
                placeholder={t('How much? (৳)')}
                aria-label={t('Tip amount')}
                className={`mt-[10px] ${fieldClass}`}
              />
            )}
          </div>
        </section>
      )}

      {!isDigital && (
        <section className="mt-[24px] flex flex-col gap-[10px]">
          <h4 className={sectionTitle}>{t('Work done')}</h4>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value.slice(0, MAX_NOTE_LENGTH))}
            rows={3}
            placeholder={t(workExamples(order).workNote)}
            aria-label={t('What work was done?')}
            className={`resize-none ${fieldClass}`}
          />
          {problem && <p className={hintText}>{t('Filled in from the client’s words. Correct it.')}</p>}
        </section>
      )}

      {!isDigital && (
        <section className="mt-[24px] flex flex-col gap-[8px]">
          <CostsQuestion value={costs} onChange={setCosts} maxTotal={costsLimit} isPurchasePrice={hasQuotedRows} />
          <p className={hintText}>{t('Costs can only be written now.')}</p>
        </section>
      )}

      {isCash && (
        <p className="mt-[16px] rounded-[10px] bg-warning-soft px-[12px] py-[10px] text-[13px] font-medium leading-relaxed text-warning">
          {t('An admin checks these with the client; wrong figures bring a warning.')}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={isSubmitting || !isReady}
        className="mt-[24px] h-[40px] w-full cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
      >
        {isSubmitting ? t('One moment...') : isCash ? t('Send for approval') : t('Confirm the work is done')}
      </button>
      <p className="mb-[24px] mt-[8px] min-h-[18px] text-center text-[12px] font-medium text-muted">
        {!isReady &&
          `${t('Still needed')}: ${[!isBillReady && t('bill'), !isLinkReady && t('work link'), !isNoteReady && t(isDigital ? 'work description' : 'what work was done'), !isCostsAnswered && t('extra costs')].filter(Boolean).join(', ') || t('the costs are more than the bill')}`}
      </p>
    </SidePanelShell>
  );
}

/** One figure of the summary panel: the quiet label over the amount. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-[2px] bg-white px-[14px] py-[10px]">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      <span className="text-[15px] font-semibold tracking-[-0.2px] text-ink">{value}</span>
    </div>
  );
}
