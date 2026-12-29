'use client';

import { chatActionClass, chatActionPlainClass } from './chat-action';
import { AmountRow, AmountRowsEditor, EMPTY_AMOUNT_ROW, sumAmountRows, toAmountItems } from './AmountRowsEditor';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { translate, useT } from '@/lib/i18n';

/*
 * The questions asked when an order is put on hold, cancelled, completed or its revision is finished:
 * - "did the client pay anything?" (hold / cancel): the cash paid; on a cancel the platform's commission is taken
 *   on it and the rest stays with the partner;
 * - "any extra costs?" (cancel with money paid, Work Complete, Revision Done with extra charges): the parts / costs,
 *   which go to the admin for approval and lower the commission. There is no later "send costs".
 */

export interface PaidAnswer {
  paid: boolean | null;
  amount: string;
}
export const EMPTY_PAID: PaidAnswer = { paid: null, amount: '' };
export const isPaidReady = (answer: PaidAnswer) => answer.paid === false || (answer.paid === true && Number(answer.amount) > 0);
export const paidPayload = (answer: PaidAnswer) => ({ clientPaid: answer.paid === true, ...(answer.paid ? { clientPaidAmount: Number(answer.amount) } : {}) });

export interface CostsAnswer {
  hasCosts: boolean | null;
  rows: AmountRow[];
}
export const EMPTY_COSTS: CostsAnswer = { hasCosts: null, rows: [EMPTY_AMOUNT_ROW] };
export const isCostsReady = (answer: CostsAnswer) =>
  answer.hasCosts === false ||
  (answer.hasCosts === true && answer.rows.length > 0 && answer.rows.every((row) => row.label.trim().length >= 2 && Number(row.amount) > 0));
/**
 * The job's own costs, started from the price the client already accepted (owner, 2026-12-10): the same parts,
 * so nothing is typed twice, with the amount left empty — there the partner writes what they **paid** for it
 * (purchase price), not what the client was charged. Labour is not a cost, so it is left out. Nothing yet priced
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

/** "The client paid ৳500" / "The client paid nothing", or null when the question was not asked. */
export function paidText(clientPaid?: boolean | null, amount?: string | number | null) {
  if (clientPaid === undefined || clientPaid === null) return null;
  return clientPaid ? `${translate('The client paid')} ${formatTaka(Number(amount ?? 0))}` : translate('The client paid nothing');
}

/** The partner has auto-approval on: when a waiting request or cost is approved on its own (an hour after `from`). */
export function autoApproveText(from: string) {
  const at = new Date(new Date(from).getTime() + 60 * 60 * 1000);
  return `${translate('With no answer by')} ${at.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })} ${translate('it is approved automatically (auto-approval is on).')}`;
}

/** The one pair of Yes / No buttons these forms use: the chosen one wears the gradient border, the other is plain. */
export function YesNo({ value, onChange, yes = 'Yes', no = 'No' }: { value: boolean | null; onChange: (value: boolean) => void; yes?: string; no?: string }) {
  const t = useT();

  return (
    <div className="mt-[8px] flex gap-[8px]">
      {[{ label: yes, value: true }, { label: no, value: false }].map((choice) => (
        <button
          key={choice.label}
          type="button"
          aria-pressed={value === choice.value}
          onClick={() => onChange(choice.value)}
          className={`flex-1 ${value === choice.value ? chatActionClass : chatActionPlainClass}`}
        >
          {t(choice.label)}
        </button>
      ))}
    </div>
  );
}

/** "Did the client pay anything?", and how much. */
export function ClientPaidQuestion({ value, onChange, isCancel, hint }: { value: PaidAnswer; onChange: (value: PaidAnswer) => void; isCancel: boolean; hint?: string }) {
  const t = useT();

  return (
    <div className="rounded-[10px] border border-line p-[10px]">
      <p className="text-[13px] font-semibold text-ink">{t('Did the client pay anything for this job?')}</p>
      <YesNo value={value.paid} onChange={(paid) => onChange({ paid, amount: paid ? value.amount : '' })} />
      {value.paid && (
        <>
          <input
            inputMode="numeric"
            value={value.amount}
            onChange={(event) => onChange({ ...value, amount: event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7) })}
            placeholder={t('How much did they pay? (৳)')}
            aria-label={t('Amount paid')}
            className="mt-[10px] w-full border-b border-ink/60 bg-transparent pb-[6px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
          />
          <p className="mt-[6px] text-[12px] font-medium text-muted">
            {t(hint ??
              (isCancel ? t('The platform commission is taken on this money; the rest is yours.') : t('It is only recorded. The amounts are worked out if the order is cancelled.')))}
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
  hint = '. The commission drops once an admin checks and approves them.',
  /** Work Complete: the lines come from the accepted price and the amount asked for is the purchase price. */
  isPurchasePrice = false,
}: {
  value: CostsAnswer;
  onChange: (value: CostsAnswer) => void;
  maxTotal?: number;
  hint?: string;
  isPurchasePrice?: boolean;
}) {
  const t = useT();
  const total = sumAmountRows(value.rows);
  const isOver = maxTotal !== undefined && value.hasCosts === true && total > maxTotal;
  return (
    <div className="rounded-[10px] border border-line p-[10px]">
      <p className="text-[13px] font-semibold text-ink">{t(isPurchasePrice ? 'Did you have to buy parts or anything else?' : 'Were there extra costs (parts and so on)?')}</p>
      <YesNo value={value.hasCosts} onChange={(hasCosts) => onChange({ ...value, hasCosts })} />
      {value.hasCosts && (
        <>
          {isPurchasePrice && (
            <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
              {t('The price you quoted the client is below. Next to each one write')} <span className="font-semibold text-ink">{t('what you paid for it')}</span> {t('(for example: ৳100 to the client, bought for ৳50, so write 50). You get back what you paid; the platform charge is worked out on the profit and the labour that are left.')}
            </p>
          )}
          <AmountRowsEditor
            rows={value.rows}
            onChange={(rows) => onChange({ ...value, rows })}
            labelPlaceholder="What was the cost for? (e.g. a capacitor)"
            addLabel="Another cost"
            maxRows={20}
            amountPlaceholder={isPurchasePrice ? t('৳ what you paid') : t('৳ amount')}
          />
          <p className={`mt-[8px] text-[12px] font-medium ${isOver ? 'text-[#d64545]' : 'text-muted'}`}>
            {isPurchasePrice ? t('Total you paid') : t('Total costs')}{': '}
            {formatTaka(total)}
            {isOver ? ` (${t('it cannot be more than')} ${formatTaka(maxTotal)})` : t(hint)}
          </p>
        </>
      )}
    </div>
  );
}
