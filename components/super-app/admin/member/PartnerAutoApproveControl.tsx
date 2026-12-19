'use client';

import { useSetPartnerAutoApprove } from '@/hooks/useAdminMember';
import { Section } from './MemberParts';
import { useT } from '@/lib/i18n';

/*
 * Admin's toggle on a partner (off by default). On: this partner's and their specialists' Hold / Cancel requests and
 * the job costs written at Work Complete / Cancel / Revision Done are approved on their own when no admin answers
 * within an hour (payment and commission settled the same way). Off: they wait until an admin approves them.
 * Every staff member who opens the panel sees it; only an admin changes it.
 */
export function PartnerAutoApproveControl({ adminId, memberId, isOn, canChange }: { adminId: string; memberId: string; isOn: boolean; canChange: boolean }) {
  const t = useT();
  const save = useSetPartnerAutoApprove(adminId, memberId);

  return (
    <Section title={t('Auto-approval')}>
      <div className="flex items-center justify-between gap-[12px]">
        <span className="flex flex-col">
          <span className="text-[14px] font-semibold text-ink">{t('Approve by itself after 1 hour')}</span>
          <span className="text-[12px] font-medium leading-relaxed text-muted">
            {isOn
              ? t('On · hold/cancel requests and expenses are approved by themselves if nobody answers within an hour.')
              : t('Off · it only happens once an admin reviews and approves it.')}
          </span>
        </span>
        {canChange && (
          <button
            type="button"
            role="switch"
            aria-checked={isOn}
            aria-label={t('Auto-approve after an hour')}
            disabled={save.isPending}
            onClick={() => save.mutate(!isOn)}
            className="relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            title={isOn ? t('Tap to turn auto-approval off') : t('Tap to turn auto-approval on')}
          >
            <span className={`absolute inset-0 rounded-full ${isOn ? 'bg-primary' : 'bg-muted/40'}`} />
            <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${isOn ? 'left-[21px]' : 'left-[3px]'}`} />
          </button>
        )}
      </div>
    </Section>
  );
}
