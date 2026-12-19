'use client';

import { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { TimedCard } from '@/hooks/useOrderCardTimes';

/** The day a moment belongs to, as a number, in the reader's own time (midnight to midnight). */
const dayOf = (at: number) => {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};

/**
 * "Today", "Yesterday", or the date itself once it is older (owner, 2026-12-10: like WhatsApp and Messenger). Bangla
 * words with English digits, and the year only when it is not this one.
 */
export function dayLabel(at: number, now = Date.now()): string {
  const today = dayOf(now);
  const day = dayOf(at);
  if (day === today) return 'Today';
  if (day === today - 24 * 60 * 60 * 1000) return 'Yesterday';
  const sameYear = new Date(day).getFullYear() === new Date(today).getFullYear();
  return new Date(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) });
}

/** The little pill in the middle of a chat that starts a new day. */
export function DaySeparator({ at }: { at: number }) {
  const t = useT();

  return (
    <div className="flex justify-center py-[2px]">
      <span className="rounded-[8px] bg-white px-[10px] py-[3px] text-[11px] font-semibold text-muted shadow-[0_1px_2px_rgba(32,41,57,0.08)]">{t(dayLabel(at))}</span>
    </div>
  );
}

/**
 * Puts a day pill before the first item of each day. Items with no real time (a card pinned to the bottom, or one
 * whose moment is unknown) never start a day of their own.
 */
export function withDaySeparators(items: TimedCard[]): TimedCard[] {
  const out: TimedCard[] = [];
  let lastDay: number | null = null;
  for (const item of items) {
    const hasTime = item.at > 0 && item.at < Number.MAX_SAFE_INTEGER;
    if (hasTime) {
      const day = dayOf(item.at);
      if (day !== lastDay) {
        out.push({ key: `day-${day}`, at: item.at, node: <DaySeparator at={item.at} /> });
        lastDay = day;
      }
    }
    out.push(item);
  }
  return out;
}

/** The same pills for a plain list of messages (the Support chat), as `nodes` to render in order. */
export function daySeparatedNodes<T>(messages: T[], at: (message: T) => string, render: (message: T) => ReactNode): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastDay: number | null = null;
  for (const message of messages) {
    const time = new Date(at(message)).getTime();
    if (!Number.isNaN(time)) {
      const day = dayOf(time);
      if (day !== lastDay) {
        nodes.push(<DaySeparator key={`day-${day}`} at={time} />);
        lastDay = day;
      }
    }
    nodes.push(render(message));
  }
  return nodes;
}
