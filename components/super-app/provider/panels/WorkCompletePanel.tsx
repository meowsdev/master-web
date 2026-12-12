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

const OPTIONS: Array<{ mode: CompletionPaymentMode; title: string; hint: string }> = [
  { mode: 'ONLINE', title: 'অনলাইন পেমেন্ট', hint: 'কাস্টমারের কাছে পেমেন্ট কার্ড যাবে। সে "Accept & Pay" করলে অর্ডার সম্পন্ন হবে।' },
  { mode: 'CASH', title: 'ক্যাশ / অফলাইন', hint: 'আপনি ক্যাশ বুঝে নিয়েছেন। Admin কাস্টমারের সাথে হিসাব মিলিয়ে অনুমোদন দিলে অর্ডার সম্পন্ন হবে।' },
];

/** The backend says no when the customer never verified their number by OTP: they cannot pay in the app. */
const canPayOnline = (order: Order) => order.canPayOnline !== false;

/*
 * How the customer pays. Online is greyed out (with the reason) for a customer who has not verified their
 * number by OTP; the backend refuses it too.
 */
function PaymentModePicker({ order, value, onChange }: { order: Order; value: CompletionPaymentMode; onChange: (mode: CompletionPaymentMode) => void }) {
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
              <span className="block text-[14px] font-semibold text-ink">{option.title}</span>
              <span className="mt-[2px] block text-[12px] font-medium text-muted">{option.hint}</span>
            </button>
          );
        })}
      </div>
      {!isOnlineAllowed && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] p-[10px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
          কাস্টমার এখনো OTP দিয়ে নম্বর ভেরিফাই করেননি, তাই অনলাইন পেমেন্ট বন্ধ। ক্যাশ নিন।
        </p>
      )}
    </>
  );
}

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'অর্ডার সম্পন্ন করতে সমস্যা হয়েছে।';
};

/*
 * "কাজ শেষ" as a right-hand panel: how the customer pays and, for cash, whether they gave a tip.
 * All rules (status, who may complete, cash vs online) are enforced by the backend.
 */
export function WorkCompletePanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
  // A revision was already paid for: finishing it only closes the order again.
  if (openRevision(order)) return <RevisionDonePanel order={order} onClose={onClose} />;
  return <PaymentCompletePanel order={order} userId={userId} onClose={onClose} />;
}

/**
 * The costs list starts from the price the customer accepted, so the same parts are never typed twice; the amounts
 * are empty, for the purchase price (owner, 2026-12-10). Untouched by the provider it follows the quote; the first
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
 * The problem the customer (or whoever placed the order) wrote when the order was made. The Work Complete note
 * starts from it (owner, 2026-12-10), so nothing is typed twice; the provider edits it, adds to it or cuts it down.
 */
export const orderProblemText = (order: Order) => (order.bookingDetail?.description ?? '').trim();

/*
 * "Revision Done": the re-work is finished. The provider / technician writes why the order came back and
 * whether the first job's quality caused it. The warranty covers the service only, so extra charges approved
 * during the revision (parts, a bigger problem) are still due: then they also pick how the customer pays.
 */
function RevisionDonePanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const { finish } = useOrderRevision(order.id);
  const issue = openRevision(order)?.issueDescription;
  const dueAmount = Number(order.dueAmount);
  const isMoneyDue = dueAmount > 0;
  // Opens with what the customer said when they sent it back; the provider corrects it to what was really wrong.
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
    <SidePanelShell title="রিভিশন শেষ করুন" onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        কাস্টমারের সমস্যা: &ldquo;{issue}&rdquo;
      </p>

      <p className="mt-[20px] text-[15px] font-semibold text-ink">কাজ শেষ হওয়ার পর কেন আবার রিভিশনে এলো?</p>
      <textarea
        value={reason}
        onChange={(event) => setReason(event.target.value.slice(0, 1000))}
        rows={4}
        placeholder="যেমন: প্রথমবার গ্যাস লিক ধরা পড়েনি, তাই ঠান্ডা হচ্ছিল না।"
        className="mt-[10px] w-full resize-none rounded-[10px] border border-line p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      {issue && (
        <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
          কাস্টমারের লেখা সমস্যা থেকে আগেই বসানো হয়েছে। ঠিক করে, কম-বেশি করে লিখে দিন।
        </p>
      )}

      <p className="mt-[16px] text-[15px] font-semibold text-ink">প্রথম কাজের কোয়ালিটিতে কি সমস্যা ছিল?</p>
      <div className="mt-[10px] flex gap-[10px]">
        {[{ label: 'হ্যাঁ, ছিল', value: true }, { label: 'না, অন্য কারণে', value: false }].map((choice) => (
          <button
            key={choice.label}
            type="button"
            aria-pressed={wasQualityIssue === choice.value}
            onClick={() => setWasQualityIssue(choice.value)}
            className={`h-[40px] flex-1 cursor-pointer rounded-[10px] text-[14px] font-semibold ${wasQualityIssue === choice.value ? 'bg-primary text-white' : 'bg-surface text-ink'}`}
          >
            {choice.label}
          </button>
        ))}
      </div>

      {isMoneyDue ? (
        <>
          <p className="mt-[20px] text-[13px] font-medium leading-relaxed text-muted">
            রিভিশনের সময় এক্সট্রা চার্জ যোগ হয়েছে। বাকি: <span className="font-semibold text-ink">{formatTaka(dueAmount)}</span>
          </p>
          <p className="mt-[12px] text-[15px] font-semibold text-ink">কাস্টমার কীভাবে পেমেন্ট করবে?</p>
          <PaymentModePicker order={order} value={paymentMode} onChange={setPaymentMode} />
          <div className="mt-[16px]">
            <CostsQuestion value={costs} onChange={setCosts} />
          </div>
        </>
      ) : (
        <p className="mt-[20px] text-[13px] font-medium leading-relaxed text-muted">
          এটি ওয়ারেন্টির কাজ, তাই নতুন কোনো পেমেন্ট বা কমিশন লাগবে না। পার্টস বা বড় সমস্যা থাকলে আগে &ldquo;Extra Charge&rdquo; পাঠান।
        </p>
      )}

      <div className="mt-[24px] flex justify-center">
        <button
          type="button"
          disabled={!isReady || finish.isPending}
          onClick={submit}
          className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {finish.isPending ? 'সম্পন্ন হচ্ছে...' : 'রিভিশন সম্পন্ন'}
        </button>
      </div>
      {!isReady && (
        <p className="mt-[10px] text-center text-[12px] font-medium text-muted">
          বাকি আছে: {[!isReasonReady && 'কারণ', wasQualityIssue === null && 'কোয়ালিটি', !isCostsAnswered && 'বাড়তি খরচ'].filter(Boolean).join(', ')}
        </p>
      )}
    </SidePanelShell>
  );
}

/*
 * The first completion: how the customer pays. Cash: the bill it was finished for (the order's bill, changeable),
 * the tip and the costs go to an admin, who checks them with the customer; the order completes once approved.
 */
function PaymentCompletePanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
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
  // The note opens with the customer's own problem text, which the provider then corrects to what was actually
  // done (owner, 2026-12-10): the field no longer blocks a finished job over typing the same thing again.
  const problem = orderProblemText(order);
  const [note, setNote] = useState(() => problem.slice(0, MAX_NOTE_LENGTH));
  const { costs, setCosts, hasQuotedRows } = useQuotedCosts(order, userId);
  const isCash = paymentMode === 'CASH';
  const bill = Number(billText);
  // The bill cannot go below what the customer already paid in the app.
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
      toast.error('টিপসের পরিমাণ লিখুন।');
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
      toast.success(isCash ? 'Admin-এর অনুমোদনের জন্য পাঠানো হয়েছে। অনুমোদন হলে অর্ডার সম্পন্ন হবে।' : 'কাস্টমারের কাছে পেমেন্ট রিকোয়েস্ট পাঠানো হয়েছে।');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['provider-assigned-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['my-orders-drawer'] }),
        // The cash Work Complete now waits for an admin: the request bar and the status history show it.
        queryClient.invalidateQueries({ queryKey: ['order-status-requests', order.id] }),
        // The costs written here show on the order's costs card.
        queryClient.invalidateQueries({ queryKey: ['expense-claims'] }),
      ]);
      onClose();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title="কাজ শেষ করুন" onClose={onClose}>
      <p className="text-[13px] font-medium text-muted">মোট বিল: {formatTaka(order.totalPrice)} • বাকি: {formatTaka(order.dueAmount)}</p>

      {isDigital ? (
        <>
          <p className="mt-[20px] text-[15px] font-semibold text-ink">কাজের ফাইল / ড্রাইভ লিঙ্ক</p>
          <input
            value={deliveryLink}
            onChange={(event) => setDeliveryLink(event.target.value.slice(0, 500))}
            placeholder="https://drive.google.com/..."
            aria-label="কাজের লিঙ্ক"
            className="mt-[10px] w-full rounded-[10px] border border-line p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <p className="mt-[16px] text-[15px] font-semibold text-ink">কী কী কাজ করেছেন</p>
          <textarea
            value={deliveryNote}
            onChange={(event) => setDeliveryNote(event.target.value.slice(0, 500))}
            rows={5}
            placeholder={'পয়েন্ট আকারে লিখুন\n- লগইন পেজ\n- অ্যাডমিন প্যানেল'}
            aria-label="কাজের বিবরণ"
            className="mt-[10px] w-full resize-y rounded-[10px] border border-line p-[12px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
          />
          <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
            কাস্টমার এই বিবরণটি পড়তে পারবেন এবং লিঙ্কটি এসেছে দেখতে পাবেন; শুধু পেমেন্ট সম্পূর্ণ না করা পর্যন্ত লিঙ্কটি খুলতে পারবেন না।
          </p>
          <p className="mt-[16px] rounded-[10px] bg-secondary/60 px-[12px] py-[10px] text-[12px] font-medium leading-relaxed text-ink">
            ডিজিটাল সার্ভিসের পেমেন্ট সম্পূর্ণ অনলাইনে হয়। কাস্টমার &ldquo;Accept &amp; Pay&rdquo; করলে অর্ডার সম্পন্ন হবে এবং লিঙ্কটি খুলে যাবে।
          </p>
        </>
      ) : (
        <>
          <p className="mt-[20px] text-[15px] font-semibold text-ink">কাস্টমার কীভাবে পেমেন্ট করবে?</p>
          <PaymentModePicker order={order} value={paymentMode} onChange={setPaymentMode} />
        </>
      )}

      {isCash && (
        <div className="mt-[16px] rounded-[12px] border border-line p-[14px]">
          <p className="text-[14px] font-semibold text-ink">কত টাকায় কাজ শেষ হলো?</p>
          <input
            inputMode="numeric"
            value={billText}
            onChange={(event) => setBillText(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 7))}
            aria-label="Bill amount"
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[8px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
          />
          <p className={`mt-[6px] text-[12px] font-medium ${isBillReady ? 'text-muted' : 'text-[#d64545]'}`}>
            {isBillReady
              ? `অর্ডারের বিল ${formatTaka(orderBill)}। কম-বেশি হলে বদলে দিন; Admin কাস্টমারের সাথে মিলিয়ে দেখবেন।`
              : `বিল লিখুন (কাস্টমার অ্যাপে ${formatTaka(advancePaid)} আগেই দিয়েছেন, এর কম হবে না)।`}
            {isBillReady && advancePaid > 0 ? ` ক্যাশে নেওয়ার কথা: ${formatTaka(Math.max(0, bill - advancePaid))}` : ''}
          </p>
        </div>
      )}

      {isCash && (
        <div className="mt-[16px] rounded-[12px] border border-line p-[14px]">
          <p className="text-[14px] font-semibold text-ink">কাস্টমার কি টিপস দিয়েছেন?</p>
          <div className="mt-[10px] flex gap-[10px]">
            {[{ label: 'হ্যাঁ', value: true }, { label: 'না', value: false }].map((choice) => (
              <button
                key={choice.label}
                type="button"
                aria-pressed={hasCashTip === choice.value}
                onClick={() => setHasCashTip(choice.value)}
                className={`h-[40px] flex-1 cursor-pointer rounded-[10px] text-[14px] font-semibold ${hasCashTip === choice.value ? 'bg-primary text-white' : 'bg-surface text-ink'}`}
              >
                {choice.label}
              </button>
            ))}
          </div>
          {hasCashTip && (
            <input
              inputMode="numeric"
              value={cashTip}
              onChange={(event) => setCashTip(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4))}
              placeholder="কত টাকা টিপস দিয়েছেন? (৳)"
              className="mt-[12px] w-full border-b border-ink/60 bg-transparent pb-[8px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
            />
          )}
        </div>
      )}

      <p className="mt-[20px] text-[15px] font-semibold text-ink">কী কাজ করা হয়েছে?</p>
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value.slice(0, MAX_NOTE_LENGTH))}
        rows={3}
        placeholder={workExamples(order).workNote}
        className="mt-[10px] w-full resize-none rounded-[10px] border border-line p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      {problem && (
        <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
          কাস্টমারের লেখা সমস্যা থেকে আগেই বসানো হয়েছে। যা আসলে করা হয়েছে, সেভাবে কম-বেশি করে ঠিক করে দিন।
        </p>
      )}

      {!isDigital && (
        <>
          <div className="mt-[16px]">
            <CostsQuestion value={costs} onChange={setCosts} maxTotal={costsLimit} isPurchasePrice={hasQuotedRows} />
          </div>
          <p className="mt-[8px] text-[12px] font-medium text-muted">খরচ শুধু এখনই লেখা যাবে। পরে কিছু যোগ করতে হলে Admin-এর সাথে যোগাযোগ করুন।</p>
        </>
      )}
      {isCash && (
        <p className="mt-[8px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
          সঠিক তথ্য দিন। Admin কাস্টমারের সাথে কথা বলে বিল, টিপস আর খরচ মিলিয়ে দেখবেন; ভুল তথ্য দিলে সতর্ক করা হবে।
        </p>
      )}

      <div className="mt-[28px] flex justify-center">
        <button type="button" onClick={submit} disabled={isSubmitting || !isReady} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
          {isSubmitting ? 'অপেক্ষা করুন...' : isCash ? 'অনুমোদনের জন্য পাঠান' : 'কাজ শেষ নিশ্চিত করুন'}
        </button>
      </div>
      {!isReady && (
        <p className="mt-[10px] text-center text-[12px] font-medium text-muted">
          বাকি আছে: {[!isBillReady && 'বিল', !isLinkReady && 'কাজের লিঙ্ক', !isNoteReady && 'কী কাজ করা হয়েছে', !isCostsAnswered && 'বাড়তি খরচ'].filter(Boolean).join(', ') || 'খরচ বিলের বেশি'}
        </p>
      )}
    </SidePanelShell>
  );
}
