'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Delete02Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { OrderQuoteItem, QuoteItemType } from '@/types/catalog.types';
import { translate, useT } from '@/lib/i18n';

export const QUOTE_ITEM_TYPE_LABEL: Record<QuoteItemType, string> = {
  PARTS: 'Parts',
  TOOLS: 'Tools',
  LABOUR: 'Work / labour',
  OTHER: 'Other',
};
const ITEM_TYPES = Object.keys(QUOTE_ITEM_TYPE_LABEL) as QuoteItemType[];

/** One line of a quotation while it is being typed. */
export interface QuoteItemRow {
  type: QuoteItemType;
  name: string;
  purpose: string;
  quantity: string;
  unitPrice: string;
  isOptional: boolean;
}

export const EMPTY_QUOTE_ROW: QuoteItemRow = { type: 'PARTS', name: '', purpose: '', quantity: '1', unitPrice: '', isOptional: false };
const MAX_ROWS = 40;

const toNumber = (value: string) => parseFloat(value) || 0;
export const quoteRowAmount = (row: QuoteItemRow) => Math.round(toNumber(row.quantity) * toNumber(row.unitPrice) * 100) / 100;

/** The total that counts (lines that may not be needed are left out) and what may come on top. */
export const quoteRowsTotals = (rows: QuoteItemRow[]) => ({
  total: rows.filter((row) => !row.isOptional).reduce((sum, row) => sum + quoteRowAmount(row), 0),
  optional: rows.filter((row) => row.isOptional).reduce((sum, row) => sum + quoteRowAmount(row), 0),
});

/**
 * Work (labour) needs no name: the kind already says what it is, so only its amount is asked for (owner, 2026-12-10).
 * Every other kind (parts, tools, other) is named.
 */
export const quoteRowNeedsName = (row: QuoteItemRow) => row.type !== 'LABOUR';
/** What goes to the backend as a line's label: what was typed, or the kind's own name for work. */
export const quoteRowLabel = (row: QuoteItemRow) => (quoteRowNeedsName(row) ? row.name.trim() : row.name.trim() || QUOTE_ITEM_TYPE_LABEL[row.type]);

/** What is wrong with the lines, in the words the form uses, or null when they can be sent. */
export function quoteRowsProblem(rows: QuoteItemRow[]): string | null {
  if (rows.some((row) => quoteRowNeedsName(row) && row.name.trim().length < 2)) return '';
  if (rows.some((row) => !(toNumber(row.quantity) > 0) || row.unitPrice.trim() === '' || quoteRowAmount(row) < 1)) return translate('Give a quantity and a rate on every line (at least ৳1 in total).');
  if (quoteRowsTotals(rows).total <= 0) return translate('Keep at least one line marked as needed.');
  return null;
}

/** The lines as the backend takes them: label and amount (what an old client sends) plus the breakdown. */
export const toQuoteItems = (rows: QuoteItemRow[]) =>
  rows.map((row) => ({
    label: quoteRowLabel(row),
    amount: quoteRowAmount(row),
    type: row.type,
    ...(row.purpose.trim() ? { purpose: row.purpose.trim() } : {}),
    quantity: toNumber(row.quantity),
    unitPrice: toNumber(row.unitPrice),
    ...(row.isOptional ? { isOptional: true } : {}),
  }));

/** A sent quote back into editable lines (old quotes had only a label and an amount). */
export const toQuoteRows = (items: OrderQuoteItem[]): QuoteItemRow[] =>
  items.map((item) => ({
    type: item.type ?? 'OTHER',
    name: item.label,
    purpose: item.purpose ?? '',
    quantity: String(item.quantity ?? 1),
    unitPrice: String(item.unitPrice ?? item.amount),
    isOptional: Boolean(item.isOptional),
  }));

const inputClass = 'w-full rounded-[8px] border border-line bg-white px-[10px] py-[8px] text-[14px] text-ink outline-none placeholder:text-muted focus:border-primary';

/*
 * A quotation's lines: what kind (parts, tools, work, other), what is needed, how many at what price, and whether it
 * may not be needed (kept out of the total). Used for a new Quotation and for editing its price.
 * Work (labour) is only an amount: its kind already says what it is, so it is asked for no name (owner, 2026-12-10).
 */
export function QuoteItemsEditor({ rows, onChange }: { rows: QuoteItemRow[]; onChange: (rows: QuoteItemRow[]) => void }) {
  const t = useT();
  const updateRow = (index: number, changes: Partial<QuoteItemRow>) => onChange(rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...changes } : row)));
  const { total, optional } = quoteRowsTotals(rows);

  return (
    <div className="flex flex-col gap-[12px]">
      {rows.map((row, index) => {
        const needsName = quoteRowNeedsName(row);
        return (
        <div key={index} className={`flex flex-col gap-[8px] rounded-[12px] border p-[12px] ${row.isOptional ? 'border-chip bg-surface' : 'border-line bg-white'}`}>
          <div className="flex items-center justify-between gap-[8px]">
            <span className="text-[13px] font-semibold text-muted">#{index + 1}</span>
            <select
              value={row.type}
              // Work keeps no name of its own, so switching to it clears one typed for a part.
              onChange={(event) => updateRow(index, { type: event.target.value as QuoteItemType, name: '', quantity: '1' })}
              aria-label={t('Item type')}
              className="h-[32px] cursor-pointer rounded-[8px] border border-line bg-white px-[8px] text-[13px] font-semibold text-ink outline-none focus:border-primary"
            >
              {ITEM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(QUOTE_ITEM_TYPE_LABEL[type])}
                </option>
              ))}
            </select>
            <span className="flex-1" />
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}
                aria-label={`${t('Remove line')} ${index + 1}`}
                className="flex size-[32px] cursor-pointer items-center justify-center rounded-full text-[#d64545] hover:bg-[#fdecec]"
              >
                <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} />
              </button>
            )}
          </div>
          {needsName && (
            <input
              value={row.name}
              onChange={(event) => updateRow(index, { name: event.target.value })}
              maxLength={100}
              placeholder={row.type === 'PARTS' ? 'Name of the part' : row.type === 'TOOLS' ? t('Name of the tool') : t('What is needed')}
              className={inputClass}
            />
          )}
          <div className={`grid items-center gap-[8px] ${needsName ? 'grid-cols-[1fr_1fr_auto]' : 'grid-cols-[1fr_auto]'}`}>
            {needsName && (
              <input type="number" inputMode="decimal" min="0.01" step="any" value={row.quantity} onChange={(event) => updateRow(index, { quantity: event.target.value })} placeholder={t('Quantity')} aria-label={t('Quantity')} className={inputClass} />
            )}
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={row.unitPrice}
              onChange={(event) => updateRow(index, { unitPrice: event.target.value })}
              placeholder={needsName ? t('Rate (৳)') : t('Labour (৳)')}
              aria-label={needsName ? t('Unit price') : t('Amount')}
              className={inputClass}
            />
            <span className="min-w-[72px] text-right text-[14px] font-semibold text-ink">{formatTaka(quoteRowAmount(row))}</span>
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-[8px] text-[13px] font-medium text-ink">
            <input type="checkbox" checked={row.isOptional} onChange={(event) => updateRow(index, { isOptional: event.target.checked })} className="size-[16px] cursor-pointer accent-primary" />
            {t('Optional · not in the total')}
          </label>
        </div>
        );
      })}

      {rows.length < MAX_ROWS && (
        <button
          type="button"
          onClick={() => onChange([...rows, EMPTY_QUOTE_ROW])}
          className="flex h-[40px] w-full cursor-pointer items-center justify-center gap-[6px] rounded-[10px] border border-dashed border-chip text-[14px] font-semibold text-primary hover:bg-surface"
        >
          <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
          {t('Add another line')}
        </button>
      )}

      <div className="flex flex-col gap-[4px] rounded-[12px] border border-line bg-surface p-[14px]">
        <div className="flex justify-between text-[15px] font-semibold text-ink">
          <span>{t('Total')}</span>
          <span>{formatTaka(total)}</span>
        </div>
        {optional > 0 && (
          <div className="flex justify-between text-[13px] font-medium text-muted">
            <span>{t('More if needed')}</span>
            <span>{formatTaka(optional)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
