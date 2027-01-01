'use client';

import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n';

/*
 * A choice of which list, one level above the filter chips: a quiet track with the picked half raised white
 * out of it (owner's drawing, 2027-01-01). It is the mobile app's `SegmentedTabs`, the same control with the
 * same parts, so the services list reads the same on a phone and in a browser.
 *
 * The picked half is **white with a hairline and a soft shadow**, never a brand fill: the list it names is
 * already on the screen under it, so the lift is enough to say which of the two is open, and a filled tab
 * would out-shout the chips below and the one action beside it. Its hairline is `border-line`, not
 * `border-chip`, on purpose -- `border-chip` on a white button is the brand's outlined *action*, and a tab
 * is not an action.
 *
 * `leading` sits **outside** the track, on its left: one control of its own beside the pair, as the owner's
 * drawing puts the services list's Services <-> Partners toggle. It hugs its words; the track takes the rest.
 *
 * The two wrap onto separate lines rather than squeeze: a sidebar is 320px wide on a tablet, and a `leading`
 * button plus two full names do not fit on one line there. Cutting "Home & Field" to "Home ..." to keep them
 * side by side costs more than the second line does.
 */
export function SegmentedTabs<T extends string>({
  tabs,
  activeId,
  onSelect,
  label,
  leading,
}: {
  tabs: ReadonlyArray<{ id: T; label: string }>;
  activeId: T;
  onSelect: (id: T) => void;
  label: string;
  leading?: ReactNode;
}) {
  const t = useT();

  return (
    <div className="flex w-full shrink-0 flex-wrap items-center gap-[8px]">
      {leading}
      <div
        role="tablist"
        aria-label={t(label)}
        className="flex h-[44px] min-w-[220px] flex-1 items-center gap-[2px] rounded-full bg-surface p-[4px]"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(tab.id)}
              className={`h-full min-w-0 flex-1 cursor-pointer truncate rounded-full px-[8px] text-[13px] font-semibold transition-colors ${
                isActive ? 'border border-line bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {t(tab.label)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
