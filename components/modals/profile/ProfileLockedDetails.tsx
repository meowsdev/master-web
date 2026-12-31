'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { myKycQueryKey } from '@/components/super-app/kyc/kyc-draft';
import { openPartnerKyc } from '@/components/super-app/kyc/PartnerKycBanner';
import { MyKyc, partnerKycService } from '@/services/partner-kyc.service';
import { User, UserRole } from '@/types/auth.types';
import { LoadingState } from '@/components/ui/BrandLoader';
import { useT } from '@/lib/i18n';

/*
 * The other half of the profile panel (owner, 2026-12-31): the details a person gave once and cannot change from
 * here, said plainly instead of simply being absent from the form. The fields themselves are the verification
 * form's (PartnerKyc and a digital partner's work profile), which the server locks the moment it is approved
 * ("Contact support to change it", partner-kyc.service.ts) -- so the profile shows them read-only and says where
 * a change goes, rather than leaving the person hunting for a field that is not there.
 *
 * Nothing here writes: it reads the same `partner-kyc/me` the banner and the form already read, off the same
 * cache key.
 */

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-[12px]">
      <span className="shrink-0 text-[13px] font-normal leading-relaxed text-muted">{label}</span>
      <span className="text-right text-[13px] font-medium leading-relaxed text-ink">{value}</span>
    </div>
  );
}

function SectionShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="w-full border-t border-line pt-[24px]">
      <h4 className="text-[16px] font-semibold text-ink">{title}</h4>
      {children}
    </section>
  );
}

/** The NID address, with the district and upazila read back as names. */
function KycAddress({ kyc }: { kyc: NonNullable<MyKyc['kyc']> }) {
  const t = useT();
  const { districts, upazilas } = useLocationOptions(kyc.districtId ?? null);
  const district = districts.find((item) => item.id === kyc.districtId)?.name ?? '';
  const upazila = upazilas.find((item) => item.id === kyc.upazilaId)?.name ?? '';
  const place = [kyc.addressDetail, upazila, district, kyc.postCode].filter(Boolean).join(', ');
  return <Row label={t('Address on the NID')} value={place} />;
}

/*
 * A partner's verified details, read-only. Before it is approved they are still the form's to change, so the
 * section points at the form instead of pretending they are fixed.
 */
export function PartnerVerifiedDetails({ user }: { user: User }) {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: myKycQueryKey(user.id),
    queryFn: () => partnerKycService.getMine().catch(() => null),
    staleTime: 60_000,
  });

  if (isLoading)
    return (
      <SectionShell title={t('Verified details')}>
        <LoadingState />
      </SectionShell>
    );
  if (!data) return null;

  const kyc = data.kyc;
  const isApproved = kyc?.status === 'APPROVED';
  const isDigital = data.kind === 'DIGITAL';

  if (!isApproved)
    return (
      <SectionShell title={t('Verified details')}>
        <p className="mt-[4px] text-[13px] font-normal leading-relaxed text-muted">
          {t('Your NID, photos and emergency contacts are part of the verification form, not this profile.')}
        </p>
        <button
          type="button"
          onClick={openPartnerKyc}
          className="mt-[12px] h-[36px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink"
        >
          {kyc?.status === 'PENDING' ? t('See what you submitted') : t('Open the verification form')}
        </button>
      </SectionShell>
    );

  return (
    <SectionShell title={t('Verified details')}>
      <p className="mt-[4px] text-[13px] font-normal leading-relaxed text-muted">{t('Verified, so these can no longer be changed here.')}</p>
      <div className="mt-[12px] flex flex-col gap-[8px]">
        <Row label={t('Name on the NID')} value={kyc.fullName} />
        <Row label={t("Father's name")} value={kyc.fatherName} />
        <Row label={t("Mother's name")} value={kyc.motherName} />
        <Row label={t('Gender')} value={kyc.gender ? t(kyc.gender === 'MALE' ? 'Male' : kyc.gender === 'FEMALE' ? 'Female' : 'Other') : ''} />
        <Row label={t('NID number')} value={kyc.nidNumber} />
        <Row label={t('Organisation')} value={kyc.organizationName} />
        <Row label={t('Trade licence')} value={kyc.tradeLicenseNo} />
        <KycAddress kyc={kyc} />
        <Row
          label={t('Emergency contacts')}
          value={kyc.emergencyContacts.map((contact) => `${contact.name} (${t(contact.relation)}) ${contact.phone}`).join(', ')}
        />
        {/* A digital partner's work profile is written by the same form, so it is locked with the rest. */}
        {isDigital && (
          <>
            <Row label={t('About me')} value={data.bio} />
            <Row label={t('Years of experience')} value={data.experienceYears ? String(data.experienceYears) : ''} />
            <Row label={t('Work links')} value={(data.portfolioLinks ?? []).join(', ')} />
            <Row label={t('CV')} value={data.cvLink || (data.cvFileKey ? t('A file was uploaded') : '')} />
          </>
        )}
      </div>
      <p className="mt-[12px] text-[13px] font-normal leading-relaxed text-muted">{t('Contact support if any of these has to change.')}</p>
    </SectionShell>
  );
}

/**
 * What this account cannot change from the profile panel at all, in the person's own words, so nobody hunts for
 * a field that was never there. Role by role; a client with nothing locked beyond their number still sees that one.
 */
function lockedFor(user: User, isApprovedPartner: boolean, isDigitalPartner: boolean): string[] {
  const locked = [
    // The login number: changing it is changing which account this is.
    'Your phone number, which is how you sign in',
  ];
  if ([UserRole.CLIENT, UserRole.PARTNER, UserRole.SPECIALIST].includes(user.role)) {
    locked.push('Your rating, completed orders and the money counted on them');
  }
  if (user.role === UserRole.SPECIALIST) {
    locked.push('The partner whose team you work in');
  }
  if (isApprovedPartner) {
    locked.push('Your NID, its address, your photos and your emergency contacts');
    if (isDigitalPartner) locked.push('Your bio, years of experience, work links and CV');
  }
  return locked;
}

/** The short "not from here" list, shown under the form as well as under the read-only profile. */
export function ProfileLockedNotes({ user }: { user: User }) {
  const t = useT();
  const { data } = useQuery({
    queryKey: myKycQueryKey(user.id),
    queryFn: () => partnerKycService.getMine().catch(() => null),
    staleTime: 60_000,
    enabled: user.role === UserRole.PARTNER,
  });
  const isApprovedPartner = data?.kyc?.status === 'APPROVED';
  const items = lockedFor(user, Boolean(isApprovedPartner), data?.kind === 'DIGITAL');

  return (
    <SectionShell title={t('Not changed from here')}>
      <ul className="mt-[8px] flex flex-col gap-[6px]">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-[8px] text-[13px] font-normal leading-relaxed text-muted">
            <span className="mt-[8px] size-[4px] shrink-0 rounded-full bg-muted" />
            {t(item)}
          </li>
        ))}
      </ul>
      <p className="mt-[10px] text-[13px] font-normal leading-relaxed text-muted">{t('Support can change these for you.')}</p>
    </SectionShell>
  );
}
