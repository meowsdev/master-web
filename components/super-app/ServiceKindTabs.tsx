'use client';

import { ServiceKind } from '@/types/catalog.types';
import { UnderlineTabs } from './UnderlineTabs';

/*
 * The two kinds of service (owner, 2026-12-12; docs/digital-service.md), between the search box and the category
 * chips of the services list. "Home & Field Service" is everything the app has always sold: a provider goes to the
 * customer's address. "Digital Service" is delivered online. The same tabs for the customer, the counselor and the
 * admin: the app is one layout.
 *
 * It is one level above the chips, so it is UnderlineTabs (master-web/CLAUDE.md), not a ChipRow.
 */
export const SERVICE_KIND_TABS: ReadonlyArray<{ id: ServiceKind; label: string }> = [
  { id: 'HOME', label: 'Home & Field Service' },
  { id: 'DIGITAL', label: 'Digital Service' },
];

export function ServiceKindTabs({ activeKind, onSelect }: { activeKind: ServiceKind; onSelect: (kind: ServiceKind) => void }) {
  return (
    <div className="-mx-[16px] px-[16px]">
      <UnderlineTabs tabs={SERVICE_KIND_TABS} activeId={activeKind} onSelect={onSelect} label="সার্ভিসের ধরন" />
    </div>
  );
}

/** A main service's kind; anything made before the two kinds existed is Home & Field. */
export const kindOf = (entry: { kind?: ServiceKind | null }): ServiceKind => entry.kind ?? 'HOME';
