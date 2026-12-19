'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useChangeSpecialistPartner } from '@/hooks/useAdminMember';
import { adminService } from '@/services/admin.service';
import { SpecialistSection } from '@/types/admin-member.types';
import { Fact, Section, formatDate } from './MemberParts';
import { useT } from '@/lib/i18n';

const selectClass = 'h-[40px] w-full cursor-pointer rounded-[8px] border border-line bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';

/* Which partner a specialist works under, and a way to move them to another one or to none. */
export function SpecialistPartnerControl({ adminId, specialist, canChange }: { adminId: string; specialist: SpecialistSection; canChange: boolean }) {
  const t = useT();
  const { data: partners = [] } = useQuery({ queryKey: ['admin-partners'], queryFn: adminService.listPartners, enabled: canChange });
  const change = useChangeSpecialistPartner(adminId);
  const currentPartnerId = specialist.partner?.profileId ?? '';
  // null = no edit yet, so the select shows the saved partner.
  const [choice, setChoice] = useState<string | null>(null);
  const selected = choice ?? currentPartnerId;

  return (
    <Section title={t('Specialist')}>
      <Fact label={t('Works for')}>{specialist.partner ? `${specialist.partner.name ?? 'Partner'} · ${specialist.partner.mobileNumber}` : 'No partner'}</Fact>
      <Fact label={t('Orders')}>{specialist.orderCount}</Fact>
      <Fact label={t('Last login')}>{specialist.lastLoginAt ? formatDate(specialist.lastLoginAt) : 'never'}</Fact>

      {/* Only an admin may move a specialist to another partner; a manager sees who they work for. */}
      {canChange && (
      <>
      <p className="mb-[6px] mt-[14px] text-[13px] font-semibold text-ink">{t('Change partner')}</p>
      <select value={selected} onChange={(event) => setChoice(event.target.value)} className={selectClass} aria-label={t('Partner')}>
        <option value="">{t('No partner')}</option>
        {partners.map((partner) => (
          <option key={partner.id} value={partner.id}>
            {partner.companyName || partner.user.name || partner.user.username || partner.user.mobileNumber}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={selected === currentPartnerId || change.isPending}
        onClick={() => change.mutate({ specialistProfileId: specialist.profileId, partnerProfileId: selected || null }, { onSuccess: () => setChoice(null) })}
        className="mt-[10px] h-[36px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
      >
        {change.isPending ? t('Saving...') : t('Save partner')}
      </button>
      </>
      )}
    </Section>
  );
}
