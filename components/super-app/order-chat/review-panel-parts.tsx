'use client';

import { useT } from '@/lib/i18n';

/*
 * The parts shared by the two staff review panels — CompletionReviewPanel (a cash "Work Complete" waiting for
 * the office) and StatusRequestReviewPanel (a hold or cancel waiting for it). Both show the same money
 * breakdown, so they read the same way and are changed in one place.
 */

/** Same rule as the backend (commissionFor): the order's percent of the amount, rounded to the taka. */
export const commissionOf = (amount: number, percent: number) => Math.round((amount * percent) / 100);

/** What an amount field accepts: digits only, no leading zero, at most `max` of them. */
export const digitsOnly = (text: string, max: number) => text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, max);

/** One "label … value" line of the breakdown; `isStrong` is the total, ruled off above it. */
export function ReviewRow({ label, value, isStrong = false }: { label: string; value: string; isStrong?: boolean }) {
  const t = useT();

  return (
    <div className={`flex justify-between gap-[12px] ${isStrong ? 'mt-[8px] border-t border-line pt-[8px] text-[15px] font-semibold text-ink' : 'mt-[6px]'}`}>
      <span>{t(label)}</span>
      <span className="text-right">{t(value)}</span>
    </div>
  );
}
