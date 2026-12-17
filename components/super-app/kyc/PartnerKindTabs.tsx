'use client';

import { ChipRow } from '@/components/super-app/ChipRow';
import type { ServiceKind } from '@/types/catalog.types';

const KINDS: ReadonlyArray<{ id: ServiceKind; label: string }> = [
  { id: 'HOME', label: 'Home & Field' },
  { id: 'DIGITAL', label: 'Digital' },
];

/*
 * Which kind of partner the applicant signs up as, asked inside the verification form at the step where the two
 * part ways (owner, 2026-12-17): everything before it — personal details, NID and photos — is the same for both,
 * so the question is only put once it changes what is asked. Picking one rewrites this step's form.
 * It can be changed until the office approves the verification.
 */
export function PartnerKindTabs({ kind, isChanging, onChange }: { kind: ServiceKind; isChanging: boolean; onChange: (kind: ServiceKind) => void }) {
  return (
    <div className="mt-[10px]">
      <p className="text-[13px] font-semibold text-ink">What kind of partner do you want to be?</p>
      <ChipRow
        chips={KINDS}
        activeId={kind}
        label="Kind of partner"
        rowClassName="py-[10px]"
        onSelect={(next) => {
          if (next !== kind && !isChanging) onChange(next);
        }}
      />
      <p className="text-[12px] font-medium leading-relaxed text-muted">
        {kind === 'DIGITAL'
          ? 'Digital: you deliver the work online, from anywhere. Tell us what you are good at and show your work.'
          : "Home & Field: you go to the client's address. Choose the areas you can travel to and the work you can do."}
      </p>
    </div>
  );
}
