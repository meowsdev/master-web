'use client';

import React, { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useHorizontalScroll } from '@/hooks/useHorizontalScroll';
import { useT } from '@/lib/i18n';

/** One filter chip: selected = the airy brand tint (`chip-soft`), not selected = #CECECE border and muted text. */
export const filterChipClass = (isActive: boolean) =>
  `h-[36px] shrink-0 cursor-pointer rounded-[20px] border px-[12px] text-[16px] font-semibold transition-colors ${
    isActive ? 'border-transparent chip-soft text-ink' : 'border-chip text-muted hover:text-ink'
  }`;

const arrowClass =
  'absolute top-1/2 z-10 flex size-[28px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition-transform hover:scale-110';

interface ChipRowProps<T extends string> {
  /** icon (optional): shown before the label, e.g. a category's picture. */
  chips: ReadonlyArray<{ id: T; label: string; icon?: ReactNode }>;
  activeId: T | null;
  onSelect: (id: T) => void;
  /** For screen readers, e.g. "Categories" or "Service information". */
  label: string;
  /** After the chips, e.g. the staff "Add" chip. */
  trailing?: ReactNode;
  /** Padding of the scrolling row (it scrolls under the arrows). */
  rowClassName?: string;
  /** Right-click (or long-press) on a chip, e.g. staff edit / delete. Without it the browser's own menu shows. */
  onChipContextMenu?: (id: T, event: React.MouseEvent) => void;
}

/*
 * The app's row of chips, used for every filter and tab row (sidebar filters, the service tabs Overview · FAQ · How to
 * Order · Review · Details, the staff editor tabs). Too many for the width: the wheel, a drag and the arrows scroll it.
 */
export function ChipRow<T extends string>({ chips, activeId, onSelect, label, trailing, rowClassName = 'px-[16px] py-[12px]', onChipContextMenu }: ChipRowProps<T>) {
  const { ref, canScrollLeft, canScrollRight, scrollByAmount, wasDragged } = useHorizontalScroll<HTMLDivElement>();
  /*
   * Every filter row in the app comes through here, so translating the label once covers them all. A chip whose
   * label is data (a category an admin typed) is simply not in the dictionary and passes through untouched.
   */
  const t = useT();

  return (
    <div className="relative">
      {canScrollLeft && (
        <button type="button" aria-label={`${t(label)}: ${t('Scroll left')}`} onClick={() => scrollByAmount(-160)} className={`${arrowClass} left-0`}>
          <ChevronLeft className="size-[16px]" />
        </button>
      )}
      <div ref={ref} role="tablist" aria-label={t(label)} className={`no-scrollbar flex cursor-grab select-none items-center gap-[8px] overflow-x-auto active:cursor-grabbing ${rowClassName}`}>
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            role="tab"
            aria-selected={activeId === chip.id}
            onClick={() => {
              if (!wasDragged()) onSelect(chip.id);
            }}
            onContextMenu={
              onChipContextMenu
                ? (event) => {
                    event.preventDefault();
                    onChipContextMenu(chip.id, event);
                  }
                : undefined
            }
            className={`${filterChipClass(activeId === chip.id)}${chip.icon ? ' flex items-center gap-[6px] pl-[6px]' : ''}`}
          >
            {chip.icon && <span className="flex size-[24px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface text-[14px]">{chip.icon}</span>}
            {t(chip.label)}
          </button>
        ))}
        {trailing}
      </div>
      {canScrollRight && (
        <button type="button" aria-label={`${t(label)}: ${t('Scroll right')}`} onClick={() => scrollByAmount(160)} className={`${arrowClass} right-0`}>
          <ChevronRight className="size-[16px]" />
        </button>
      )}
    </div>
  );
}
