'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  CursorMagicSelection01Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
import { ServiceKind } from '@/types/catalog.types';
import { SegmentedTabs } from './SegmentedTabs';
import { SERVICE_KIND_TABS } from './ServiceKindTabs';
import { useT } from '@/lib/i18n';

/** Which list the first tab is showing: the catalog, or the people who work in it. */
export type CatalogMode = 'SERVICES' | 'PARTNERS';

/*
 * The services list's band of choices (owner's drawing, 2027-01-01): the Services <-> Partners toggle, and
 * beside it the Home & Field / Digital tabs.
 *
 * **Two separate parts.** The toggle is a button of its own, and the two kinds sit in a track of their own.
 * They are not one row of tabs, because they are not one question: the toggle swaps **what the list is** --
 * services to order, or the partners who do them -- while the tabs and the category chips under them narrow
 * whichever of the two is showing. Putting them in one strip read as three tabs of equal standing, which is
 * not what either of them does.
 *
 * The same control, part for part, as the mobile app's `features/catalog/components/CatalogModeTabs.tsx`: the
 * owner's rule is one design pattern in both places, so a change here is made there in the same breath.
 *
 * The toggle reads "Services" while the catalog is up and "Partners" once it has been pressed, so it always
 * says what is on screen, and it carries a chevron -- down while the catalog is up, up once the partners are --
 * because a word on its own does not say it can be pressed.
 *
 * **It is white in both states** (owner's drawing, 2027-01-01). Filling it once pressed made it the loudest
 * thing in the sidebar, over the tabs beside it and the chips under it, and the list it chose is already on
 * screen, so nothing needs marking.
 */
export function CatalogModeTabs({
  mode,
  onSelectMode,
  activeKind,
  onSelectKind,
}: {
  mode: CatalogMode;
  onSelectMode: (mode: CatalogMode) => void;
  activeKind: ServiceKind;
  onSelectKind: (kind: ServiceKind) => void;
}) {
  const t = useT();
  const isPartners = mode === 'PARTNERS';

  return (
    <div className="pt-[12px]">
      <SegmentedTabs
        tabs={SERVICE_KIND_TABS}
        activeId={activeKind}
        onSelect={onSelectKind}
        label="Service kind"
        leading={
          <button
            type="button"
            aria-pressed={isPartners}
            onClick={() => onSelectMode(isPartners ? 'SERVICES' : 'PARTNERS')}
            className="flex h-[44px] shrink-0 cursor-pointer items-center gap-[5px] rounded-full border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink"
          >
            <HugeiconsIcon icon={isPartners ? UserCircleIcon : CursorMagicSelection01Icon} size={15} strokeWidth={2} />
            {t(isPartners ? 'Partners' : 'Services')}
            <HugeiconsIcon icon={isPartners ? ArrowUp01Icon : ArrowDown01Icon} size={15} strokeWidth={2} />
          </button>
        }
      />
    </div>
  );
}
