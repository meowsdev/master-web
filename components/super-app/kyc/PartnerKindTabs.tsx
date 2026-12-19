'use client';

import { ChipRow } from '@/components/super-app/ChipRow';
import type { ServiceKind } from '@/types/catalog.types';
import { useT } from '@/lib/i18n';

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
  const t = useT();
  return (
    <div className="mt-[10px]">
      <p className="text-[13px] font-semibold text-ink">{t('Partner type')}</p>
      <ChipRow
        chips={KINDS}
        activeId={kind}
        label={t('Kind of partner')}
        rowClassName="py-[10px]"
        onSelect={(next) => {
          if (next !== kind && !isChanging) onChange(next);
        }}
      />
      <p className="text-[12px] font-medium leading-relaxed text-muted">
        {kind === 'DIGITAL' ? t('You work online, from anywhere.') : t("You go to the client's address.")}
      </p>
    </div>
  );
}
