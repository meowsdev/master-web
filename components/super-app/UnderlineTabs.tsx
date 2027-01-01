'use client';

import { useT } from '@/lib/i18n';

/*
 * Full-width tabs at the top of a sidebar, above its search: a choice of WHICH list (e.g. "My orders | All orders"),
 * one level above the filter chips (ChipRow), which narrow that list. Each tab takes an equal share of the width; the
 * chosen one is ink text with the brand gradient underline (yellow → green → blue), the others muted.
 *
 * `leading` sits before the tabs and takes only the width it needs: the services list puts its Services ⇄ Partners
 * toggle there, so the one control that swaps the whole list stands beside the tabs that narrow it (owner, 2027-01-01).
 */
export function UnderlineTabs<T extends string>({ tabs, activeId, onSelect, label, leading }: { tabs: ReadonlyArray<{ id: T; label: string }>; activeId: T; onSelect: (id: T) => void; label: string; leading?: React.ReactNode }) {
  const t = useT();

  return (
    <div className="flex w-full shrink-0 items-center gap-[10px] border-b border-line">
      {leading}
      <div role="tablist" aria-label={t(label)} className="flex min-w-0 flex-1">
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(tab.id)}
              className={`relative h-[44px] flex-1 cursor-pointer truncate px-[8px] text-[15px] font-semibold transition-colors ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`}
            >
              {t(tab.label)}
              {isActive && <span aria-hidden className="absolute inset-x-0 bottom-[-1px] h-[3px] rounded-full" style={{ backgroundImage: 'var(--gradient-primary)' }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
