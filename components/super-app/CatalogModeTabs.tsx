'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  CursorMagicSelection01Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
import { ServiceKind } from '@/types/catalog.types';
import { SERVICE_KIND_TABS } from './ServiceKindTabs';
import { UnderlineTabs } from './UnderlineTabs';
import { useT } from '@/lib/i18n';

/** Which list the first tab is showing: the catalog, or the people who work in it. */
export type CatalogMode = 'SERVICES' | 'PARTNERS';

/*
 * The services list's one row of choices (owner, 2027-01-01): the Services ⇄ Partners toggle, then the
 * Home & Field / Digital tabs.
 *
 * The toggle swaps **what the list is** -- services to order, or the partners who do them -- and the tabs and
 * category chips under it go on narrowing whichever of the two is showing, unchanged. It reads "Services" while
 * the catalog is up and "Partners" once it has been pressed, so the button always says what is on screen.
 *
 * It carries a chevron (owner's drawing, 2027-01-01), because a word on its own does not say it can be pressed:
 * pointing down while the catalog is up, up once the partners are, so the mark says there is another list behind
 * this one and which way it went.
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
    <div className="-mx-[16px] px-[16px]">
      <UnderlineTabs
        tabs={SERVICE_KIND_TABS}
        activeId={activeKind}
        onSelect={onSelectKind}
        label={t('Service kind')}
        leading={
          <button
            type="button"
            aria-pressed={isPartners}
            onClick={() => onSelectMode(isPartners ? 'SERVICES' : 'PARTNERS')}
            className={`flex h-[32px] shrink-0 cursor-pointer items-center gap-[6px] rounded-full px-[12px] text-[13px] font-semibold transition-colors ${
              isPartners ? 'bg-primary text-white' : 'border border-chip bg-white text-ink'
            }`}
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
