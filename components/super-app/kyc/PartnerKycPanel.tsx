'use client';

import { useT } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { MyKyc } from '@/services/partner-kyc.service';
import { LoadingState } from '@/components/ui/BrandLoader';
import { PartnerApplyForm } from './PartnerApplyForm';
import { mySubject } from './kyc-subject';

/*
 * The partner's own verification, on the right after login: the application form (PartnerApplyForm) filled in and
 * sent by them. Sent for admin review; a rejection comes back with the reason, to fix and send again. Approved:
 * read-only.
 */
export function PartnerKycPanel({ userId, onClose }: { userId: string; onClose: () => void }) {
  const t = useT();
  const subject = mySubject(userId);
  const { data, isLoading, isError } = useQuery({ queryKey: subject.queryKey, queryFn: subject.load });

  return (
    <SidePanelShell title={t('Verification (KYC)')} onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The details could not be loaded, please try again in a little while.')}</p>}
      {data && (
        <div className="pb-[24px]">
          {data.kyc?.status === 'APPROVED' ? (
            <ApprovedSummary info={data} />
          ) : (
            <PartnerApplyForm key={data.kyc?.submittedAt ?? 'new'} subject={subject} info={data} onDone={onClose} />
          )}
        </div>
      )}
    </SidePanelShell>
  );
}

function ApprovedSummary({ info }: { info: MyKyc }) {
  const t = useT();
  const kyc = info.kyc!;
  return (
    <div className="mt-[16px] flex flex-col gap-[6px] text-[14px] font-medium text-ink">
      <p>{t('Name:')} {kyc.fullName}</p>
      <p>{t('NID:')} {kyc.nidNumber}</p>
      <p>{t('Emergency contacts:')} {kyc.emergencyContacts.map((contact) => `${contact.name} (${t(contact.relation)})`).join(', ')}</p>
      <p className="mt-[8px] text-[12px] text-muted">{t('Contact support if you need to change these details.')}</p>
    </div>
  );
}
