'use client';

import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { useT } from '@/lib/i18n';

/**
 * Copies one short value (an order number, a phone number) to the clipboard and ticks for two seconds, so the
 * person sees it worked without a toast covering the screen. A number that is only shown masked is never given a
 * copy button: the caller decides, by leaving it out (owner, 2026-12-10).
 */
export function CopyButton({ value, label, size = 14, className = '' }: { value: string; label: string; size?: number; className?: string }) {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = async (event: { stopPropagation: () => void; preventDefault: () => void }) => {
    // The order number often sits inside a row that opens something: copying must not open it.
    event.stopPropagation();
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return; // No clipboard (an old browser, or the page is not on https): nothing is copied, nothing breaks.
    }
    setIsCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      title={isCopied ? 'Copied' : label}
      aria-label={label}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] p-[4px] align-middle transition-colors ${isCopied ? 'text-primary' : 'text-muted hover:bg-surface hover:text-ink'} ${className}`}
    >
      <HugeiconsIcon icon={isCopied ? Tick02Icon : Copy01Icon} size={size} strokeWidth={2} />
    </button>
  );
}

/** A number the backend hid is written "017****4585"; the whole number never has a star in it. */
export const isWholePhoneNumber = (number?: string | null) => Boolean(number && !number.includes('*'));

/**
 * The copy button for a phone number: shown only to someone who has the whole number (owner, 2026-12-10).
 * A masked one gets nothing at all, so no screen offers to copy "017****4585".
 */
export function PhoneCopyButton({ number, size = 13 }: { number?: string | null; size?: number }) {
  const t = useT();
  if (!isWholePhoneNumber(number)) return null;
  return <CopyButton value={number as string} label={t('Copy the number')} size={size} />;
}
