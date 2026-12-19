'use client';

import { useSetPayVerified } from '@/hooks/useAdminMember';
import { Section } from './MemberParts';
import { useT } from '@/lib/i18n';

interface MemberPayVerifiedControlProps {
  adminId: string;
  memberId: string;
  /** Their number is verified by OTP: without it no tick is shown at all. */
  isVerified: boolean;
  isOn: boolean;
  canChange: boolean;
}

/*
 * Paid verification (owner, 2026-12-17): the blue tick. There is no payment gateway for it yet, so an admin switches
 * it on by hand once the money is in, the way manual bKash payments are handled. The tick beside the name is black
 * while only the number is verified (OTP) and turns blue when this is on too. Every staff member who may open the
 * panel sees the state; only an admin changes it.
 */
export function MemberPayVerifiedControl({ adminId, memberId, isVerified, isOn, canChange }: MemberPayVerifiedControlProps) {
  const t = useT();
  const save = useSetPayVerified(adminId, memberId);

  return (
    <Section title={t('Verification')}>
      <div className="flex items-center justify-between gap-[12px]">
        <span className="flex flex-col">
          <span className="text-[14px] font-semibold text-ink">{t('Paid verification (blue tick)')}</span>
          <span className="text-[12px] font-medium leading-relaxed text-muted">
            {!isVerified
              ? t('Their number is not verified by OTP yet, so no tick is shown beside their name, paid or not.')
              : isOn
                ? t('On · a blue tick shows beside their name everywhere.')
                : t('Off · a black tick shows beside their name (number verified only).')}
          </span>
        </span>
        {canChange && (
          <button
            type="button"
            role="switch"
            aria-checked={isOn}
            aria-label={t('Paid verification')}
            disabled={save.isPending}
            onClick={() => save.mutate(!isOn)}
            className="relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            title={isOn ? t('Tap to turn paid verification off') : t('Tap to turn paid verification on')}
          >
            <span className={`absolute inset-0 rounded-full ${isOn ? 'bg-primary' : 'bg-muted/40'}`} />
            <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${isOn ? 'left-[21px]' : 'left-[3px]'}`} />
          </button>
        )}
      </div>
    </Section>
  );
}
