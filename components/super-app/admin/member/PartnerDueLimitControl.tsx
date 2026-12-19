'use client';

import { useState } from 'react';
import { useSetPartnerDueLimit } from '@/hooks/useAdminMember';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Fact, Section } from './MemberParts';
import { useT } from '@/lib/i18n';

const inputClass = 'h-[40px] w-full rounded-[8px] border border-line bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const saveButtonClass =
  'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';

const isLimit = (text: string) => text.trim() !== '' && Number.isInteger(Number(text)) && Number(text) >= 0;

interface PartnerDueLimitControlProps {
  adminId: string;
  memberId: string;
  /** What they owe right now, in taka. */
  dueAmount: number;
  /** The limit that applies to them: their own, or the shared one. */
  dueLimit: number;
  /** false = they follow the shared limit (no limit of their own). */
  dueLimitIsCustom: boolean;
  globalDueLimit: number;
  /** A company employee is never stopped by a due, whatever the limit says. */
  isCompanyEmployee: boolean;
  canChange: boolean;
}

/*
 * How much this partner may owe the platform and still accept work (owner, 2026-12-13). Below the limit nothing
 * changes; once the due reaches it they can no longer accept, though the order and its notification still reach
 * them. Empty box = the limit every partner shares. Every staff member sees it; only an admin changes it.
 */
export function PartnerDueLimitControl({ adminId, memberId, dueAmount, dueLimit, dueLimitIsCustom, globalDueLimit, isCompanyEmployee, canChange }: PartnerDueLimitControlProps) {
  const t = useT();
  const save = useSetPartnerDueLimit(adminId, memberId);
  // null = no edit yet, so the box shows what is saved.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? (dueLimitIsCustom ? String(dueLimit) : '');
  const isStopped = !isCompanyEmployee && dueAmount >= dueLimit;

  return (
    <Section title={t('Due limit')}>
      <Fact label={t('Owes now')}>
        {formatTaka(dueAmount)}
        {isStopped && <span className="font-semibold text-[#d64545]"> · {t('cannot accept new orders')}</span>}
      </Fact>
      <Fact label={t('May owe up to')}>
        {formatTaka(dueLimit)} {!dueLimitIsCustom && <span className="font-medium text-muted">({t('global')})</span>}
      </Fact>

      {isCompanyEmployee ? (
        <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
          {t('A company employee is never stopped by a due: their cash goes to a counselor, so this limit does not apply to them.')}
        </p>
      ) : (
        canChange && (
          <>
            <p className="mb-[6px] mt-[14px] text-[13px] font-semibold text-ink">{t('This partner&apos;s own limit (৳)')}</p>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={100}
              value={text}
              placeholder={`Empty = the shared limit (${formatTaka(globalDueLimit)})`}
              onChange={(event) => setDraft(event.target.value)}
              className={inputClass}
              aria-label={t("This partner's own due limit")}
            />
            {text.trim() !== '' && !isLimit(text) && <p className="mt-[6px] text-[13px] font-medium text-[#d64545]">{t('Write a whole number, 0 or more, or leave it empty.')}</p>}
            <p className="mt-[6px] text-[12px] font-medium text-muted">
              Owing less than this they can still take work; at this amount they cannot accept, though the order and its notification still reach them.
            </p>
            <div className="mt-[10px] flex flex-wrap gap-[8px]">
              <button
                type="button"
                disabled={
                  save.isPending ||
                  (text.trim() === '' ? !dueLimitIsCustom : !isLimit(text) || (dueLimitIsCustom && Number(text) === dueLimit))
                }
                onClick={() => save.mutate(text.trim() === '' ? null : Number(text))}
                className={saveButtonClass}
              >
                {save.isPending ? t('Saving...') : t('Save')}
              </button>
            </div>
          </>
        )
      )}
    </Section>
  );
}
