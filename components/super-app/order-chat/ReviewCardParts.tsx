'use client';

import { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon } from '@hugeicons/react';
import { Clock01Icon, LockIcon, StarIcon } from '@hugeicons/core-free-icons';
import { Order } from '@/types/order.types';

/*
 * The pieces every review / rating card of an order is built from, so they look alike on every role's screen: a white
 * card like the other chat cards, gold stars, the comment in a soft box, a 40px primary button and one status line
 * about the blind window (each side sees the other's review only once both are in, or 72 hours after completion).
 */

const RATING_STEPS = [1, 2, 3, 4, 5];

/** The stars: buttons when `onChange` is given, a plain picture of the rating otherwise. */
export function StarRow({ value, onChange, label = 'Rating' }: { value: number; onChange?: (value: number) => void; label?: string }) {
  const t = useT();

  if (!onChange) {
    return (
      <div aria-label={`${value} ${t('out of 5')}`} className="flex gap-[4px]">
        {RATING_STEPS.map((step) => (
          <HugeiconsIcon key={step} icon={StarIcon} size={22} className={step <= value ? 'text-[#f5a524]' : 'text-faint'} fill={step <= value ? 'currentColor' : 'none'} />
        ))}
      </div>
    );
  }
  return (
    <div role="radiogroup" aria-label={t(label)} className="flex justify-center gap-[8px]">
      {RATING_STEPS.map((step) => (
        <button key={step} type="button" role="radio" aria-checked={value === step} aria-label={`${step} ${t('star')}`} onClick={() => onChange(step)} className="cursor-pointer transition-transform hover:scale-110">
          <HugeiconsIcon icon={StarIcon} size={30} className={step <= value ? 'text-[#f5a524]' : 'text-faint'} fill={step <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}

/** A small amber tag, e.g. "Not published" on what staff see before the reviews are published. */
export function ReviewTag({ children }: { children: ReactNode }) {
  const t = useT();

  return <span className="shrink-0 rounded-full bg-[#fff4e5] px-[8px] py-[2px] text-[11px] font-semibold text-[#b7791f]">{typeof children === 'string' ? t(children) : children}</span>;
}

/** The card itself: title (with an optional tag), a hint line, the body and an optional footer. */
export function ReviewCardShell({ title, tag, hint, children, footer }: { title: string; tag?: ReactNode; hint?: ReactNode; children?: ReactNode; footer?: ReactNode }) {
  const t = useT();

  return (
    <article className="w-full max-w-[460px] self-center rounded-[12px] bg-white p-[14px] text-ink">
      <header className="flex items-center justify-between gap-[8px]">
        <h3 className="text-[14px] font-semibold">{t(title)}</h3>
        {tag}
      </header>
      {hint && <p className="mt-[2px] text-[12px] font-medium text-muted">{typeof hint === 'string' ? t(hint) : hint}</p>}
      {children && <div className="mt-[12px]">{children}</div>}
      {footer && <footer className="mt-[14px]">{footer}</footer>}
    </article>
  );
}

/** What was written, read-only. */
export function ReviewComment({ text }: { text?: string | null }) {
  const t = useT();

  return text?.trim() ? (
    <p className="mt-[10px] rounded-[10px] bg-surface px-[12px] py-[10px] text-[14px] font-medium leading-relaxed text-ink">{text}</p>
  ) : (
    <p className="mt-[10px] text-[13px] font-medium text-muted">{t('No comment was written.')}</p>
  );
}

/** Writing the comment. */
export function ReviewCommentInput({ value, onChange, maxLength }: { value: string; onChange: (value: string) => void; maxLength: number }) {
  const t = useT();

  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      maxLength={maxLength}
      rows={2}
      placeholder={t('Write a comment (optional)')}
      className="mt-[14px] w-full resize-none rounded-[10px] border border-line px-[12px] py-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
    />
  );
}

/** The card's main button: 40px, primary. */
export function ReviewSubmitButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  const t = useT();

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-[40px] w-full cursor-pointer rounded-[10px] bg-primary px-[18px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
    >
      {t(label)}
    </button>
  );
}

const endsText = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Whether a review can still be written on this order (completed, within 72 hours, not yet published). */
export function isReviewOpen(order: Order) {
  if (order.reviewsPublishedAt || !order.reviewWindowEndsAt) return false;
  return Date.now() < new Date(order.reviewWindowEndsAt).getTime();
}

/** One line about the blind window, for the side looking at their own (given or not yet given) review. */
export function ReviewWindowNote({ order, isMineGiven, other }: { order: Order; isMineGiven: boolean; other: string }) {
  const t = useT();
  let icon = Clock01Icon;
  let text: string;
  if (order.reviewsPublishedAt) {
    text = t('Both reviews are published.');
  } else if (isMineGiven) {
    icon = LockIcon;
    text = order.reviewWindowEndsAt
      ? `${t('Both are published together once')} ${t(other)} ${t('reviews, or at')} ${endsText(order.reviewWindowEndsAt)}. ${t('Until then neither side sees the other’s.')}`
      : `${t('Both are published together once')} ${t(other)} ${t('reviews.')}`;
  } else {
    text = order.reviewWindowEndsAt ? `${t('It can be given until')} ${endsText(order.reviewWindowEndsAt)}. ${t('Both reviews are published together.')}` : t('Both reviews are published together.');
  }
  return (
    <p className="mt-[10px] flex items-start gap-[6px] text-[12px] font-medium leading-relaxed text-muted">
      <HugeiconsIcon icon={icon} size={14} strokeWidth={1.8} className="mt-[2px] shrink-0" />
      <span>{text}</span>
    </p>
  );
}
