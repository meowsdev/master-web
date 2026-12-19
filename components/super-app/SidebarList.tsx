'use client';

import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n';

/*
 * The frame every sidebar list is built in. Ten sidebars wrote the same scrolling box by hand and nineteen
 * wrote the same "Loading…" / "Nothing matched" paragraph, each a copy of the same class string, so one of them
 * drifting was only a matter of time.
 *
 * These are the parts that were already identical, and nothing more: what goes between them is each sidebar's
 * own (a banner, a count, extra sections), so no sidebar has to bend itself to a shape that is not its own.
 */

/*
 * Written out, never built from a variable: Tailwind reads these class names out of the source, so a name put
 * together at runtime (`pb-[${x}]`) would leave no padding at all.
 */
const BOTTOM_PADDING = { '8px': 'pb-[8px]', '24px': 'pb-[24px]' } as const;

/** The scrolling box under a sidebar's header: the rows live in here. */
export function SidebarScroll({ bottom = '8px', className = '', children }: { bottom?: keyof typeof BOTTOM_PADDING; className?: string; children: ReactNode }) {
  return <div className={`min-h-0 flex-1 overflow-y-auto px-[16px] ${BOTTOM_PADDING[bottom]} ${className}`.trim()}>{children}</div>;
}

/*
 * The three message lines below are given as children. Almost always that is one English sentence, so each one
 * translates it here: every sidebar in the app gets its wait / empty / error line in the chosen language without
 * touching nineteen files.
 */
const Say = ({ children }: { children: ReactNode }) => {
  const t = useT();
  return <>{typeof children === 'string' ? t(children) : children}</>;
};

/** A sidebar list waiting for its rows, where the wait is words rather than the brand loader. */
export function SidebarLoading({ children }: { children: ReactNode }) {
  return <p className="p-[16px] text-center text-[14px] font-medium text-muted"><Say>{children}</Say></p>;
}

/** A sidebar list with nothing to show: nothing there at all, or nothing matching the search and chips. */
export function SidebarEmpty({ children }: { children: ReactNode }) {
  return <p className="p-[24px] text-center text-[14px] font-medium text-muted"><Say>{children}</Say></p>;
}

/** A sidebar list that could not be loaded. */
export function SidebarError({ children }: { children: ReactNode }) {
  return <p className="p-[16px] text-center text-[14px] font-medium text-[#d64545]"><Say>{children}</Say></p>;
}
