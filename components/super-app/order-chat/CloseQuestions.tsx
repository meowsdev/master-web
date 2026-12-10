'use client';

import { AmountRow, AmountRowsEditor, EMPTY_AMOUNT_ROW, sumAmountRows, toAmountItems } from './AmountRowsEditor';
import { formatTaka } from '@/components/modals/place-order/format-taka';

/*
 * The questions asked when an order is put on hold, cancelled, completed or its revision is finished:
 * - "did the customer pay anything?" (hold / cancel): the cash paid; on a cancel the platform's commission is taken
 *   on it and the rest stays with the provider;
 * - "any extra costs?" (cancel with money paid, Work Complete, Revision Done with extra charges): the parts / costs,
 *   which go to the admin for approval and lower the commission. There is no later "send costs".
 */

export interface PaidAnswer {
  paid: boolean | null;
  amount: string;
}
export const EMPTY_PAID: PaidAnswer = { paid: null, amount: '' };
export const isPaidReady = (answer: PaidAnswer) => answer.paid === false || (answer.paid === true && Number(answer.amount) > 0);
export const paidPayload = (answer: PaidAnswer) => ({ customerPaid: answer.paid === true, ...(answer.paid ? { customerPaidAmount: Number(answer.amount) } : {}) });

export interface CostsAnswer {
  hasCosts: boolean | null;
  rows: AmountRow[];
}
export const EMPTY_COSTS: CostsAnswer = { hasCosts: null, rows: [EMPTY_AMOUNT_ROW] };
export const isCostsReady = (answer: CostsAnswer) =>
  answer.hasCosts === false ||
  (answer.hasCosts === true && answer.rows.length > 0 && answer.rows.every((row) => row.label.trim().length >= 2 && Number(row.amount) > 0));
/**
 * The job's own costs, started from the price the customer already accepted (owner, 2026-12-10): the same parts,
 * so nothing is typed twice, with the amount left empty — there the provider writes what they **paid** for it
 * (ক্রয় মূল্য), not what the customer was charged. Labour is not a cost, so it is left out. Nothing yet priced
 * (a catalog order) gives an empty list, as before.
 */
export const costRowsFromQuote = (items: Array<{ label: string; amount: number | string; quantity?: number; type?: string }>): AmountRow[] =>
  items
    .filter((item) => item.type !== 'LABOUR')
    .map((item) => ({
      label: item.quantity && item.quantity > 1 ? `${item.label} × ${item.quantity}` : item.label,
      amount: '',
      soldFor: Number(item.amount),
    }));

/** The costs to send, or undefined when there are none. */
export const costsPayload = (answer: CostsAnswer) => (answer.hasCosts ? toAmountItems(answer.rows) : undefined);

/** "কাস্টমার ৳500 দিয়েছেন" / "কাস্টমার কোনো টাকা দেননি", or null when the question was not asked. */
export function paidText(customerPaid?: boolean | null, amount?: string | number | null) {
  if (customerPaid === undefined || customerPaid === null) return null;
  return customerPaid ? `কাস্টমার ${formatTaka(Number(amount ?? 0))} দিয়েছেন` : 'কাস্টমার কোনো টাকা দেননি';
}

/** The provider has auto-approval on: when a waiting request or cost is approved on its own (an hour after `from`). */
export function autoApproveText(from: string) {
  const at = new Date(new Date(from).getTime() + 60 * 60 * 1000);
  return `${at.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })}-এর মধ্যে উত্তর না দিলে নিজে থেকে অনুমোদন হবে (অটো-অনুমোদন চালু)।`;
}

function YesNo({ value, onChange, yes = 'হ্যাঁ', no = 'না' }: { value: boolean | null; onChange: (value: boolean) => void; yes?: string; no?: string }) {
  return (
    <div className="mt-[8px] flex gap-[8px]">
      {[{ label: yes, value: true }, { label: no, value: false }].map((choice) => (
        <button
          key={choice.label}
          type="button"
          aria-pressed={value === choice.value}
          onClick={() => onChange(choice.value)}
          className={`h-[40px] flex-1 cursor-pointer rounded-[10px] text-[14px] font-semibold ${value === choice.value ? 'bg-primary text-white' : 'bg-surface text-ink'}`}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

/** "Did the customer pay anything?", and how much. */
export function CustomerPaidQuestion({ value, onChange, isCancel, hint }: { value: PaidAnswer; onChange: (value: PaidAnswer) => void; isCancel: boolean; hint?: string }) {
  return (
    <div className="rounded-[10px] border border-line p-[10px]">
      <p className="text-[13px] font-semibold text-ink">কাস্টমার কি এই কাজের জন্য কোনো টাকা দিয়েছেন?</p>
      <YesNo value={value.paid} onChange={(paid) => onChange({ paid, amount: paid ? value.amount : '' })} />
      {value.paid && (
        <>
          <input
            inputMode="numeric"
            value={value.amount}
            onChange={(event) => onChange({ ...value, amount: event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7) })}
            placeholder="কত টাকা দিয়েছেন? (৳)"
            aria-label="Amount paid"
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
          />
          <p className="mt-[6px] text-[12px] font-medium text-muted">
            {hint ??
              (isCancel ? 'এই টাকার উপর প্ল্যাটফর্মের কমিশন কাটা হবে, বাকিটা আপনার।' : 'শুধু লিখে রাখা হবে। অর্ডার Cancel হলে তখন হিসাব হবে।')}
          </p>
        </>
      )}
    </div>
  );
}

/** "Any extra costs (parts)?", and what they were. */
export function CostsQuestion({
  value,
  onChange,
  maxTotal,
  hint = '। Admin দেখে অনুমোদন দিলে কমিশন কমবে।',
  /** Work Complete: the lines come from the accepted price and the amount asked for is the purchase price. */
  isPurchasePrice = false,
}: {
  value: CostsAnswer;
  onChange: (value: CostsAnswer) => void;
  maxTotal?: number;
  hint?: string;
  isPurchasePrice?: boolean;
}) {
  const total = sumAmountRows(value.rows);
  const isOver = maxTotal !== undefined && value.hasCosts === true && total > maxTotal;
  return (
    <div className="rounded-[10px] border border-line p-[10px]">
      <p className="text-[13px] font-semibold text-ink">{isPurchasePrice ? 'পার্টস বা অন্য কিছু কিনতে হয়েছে?' : 'বাড়তি কোনো খরচ (পার্টস ইত্যাদি) হয়েছে?'}</p>
      <YesNo value={value.hasCosts} onChange={(hasCosts) => onChange({ ...value, hasCosts })} />
      {value.hasCosts && (
        <>
          {isPurchasePrice && (
            <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
              কাস্টমারকে যে দাম বলেছিলেন সেটাই নিচে আছে। প্রতিটির পাশে <span className="font-semibold text-ink">আপনার ক্রয় মূল্য</span> লিখুন (যেমন: কাস্টমারের কাছে ৳100, কিনেছেন ৳50 হলে লিখবেন 50)। ক্রয় মূল্যটা আপনি ফেরত পাবেন; বাকি লাভ ও মজুরির উপর প্ল্যাটফর্ম চার্জ হিসাব হবে।
            </p>
          )}
          <AmountRowsEditor
            rows={value.rows}
            onChange={(rows) => onChange({ ...value, rows })}
            labelPlaceholder="কী খরচ? (যেমন: ক্যাপাসিটর)"
            addLabel="আরেকটা খরচ"
            maxRows={20}
            amountPlaceholder={isPurchasePrice ? '৳ ক্রয় মূল্য' : '৳ পরিমাণ'}
          />
          <p className={`mt-[8px] text-[12px] font-medium ${isOver ? 'text-[#d64545]' : 'text-muted'}`}>
            {isPurchasePrice ? 'মোট ক্রয় মূল্য: ' : 'মোট খরচ: '}
            {formatTaka(total)}
            {isOver ? ` (${formatTaka(maxTotal)}-এর বেশি হতে পারবে না)` : hint}
          </p>
        </>
      )}
    </div>
  );
}
