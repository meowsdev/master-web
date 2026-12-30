'use client';

import { useT } from '@/lib/i18n';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { LoadingState } from '@/components/ui/BrandLoader';
import { PartnerApplyForm } from '../../kyc/PartnerApplyForm';
import { memberSubject } from '../../kyc/kyc-subject';

/*
 * Admin or counselor: fill in a partner's application form and verify it at once, e.g. to get them working before
 * they have opened the app.
 *
 * It is not a form of its own. It is the partner's own form (PartnerApplyForm), written to their account instead
 * of the office's (owner, 2026-12-30): the same four steps, the same Home & Field / Digital tabs, the same work
 * areas and services, and the same list of what each step still needs — the office cannot skip what the partner
 * cannot skip. The one difference is at the end: this one verifies as it saves.
 */
export function AdminKycFillPanel({ adminId, memberId, onClose }: { adminId: string; memberId: string; onClose: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const subject = memberSubject(memberId);
  const { data, isLoading, isError } = useQuery({ queryKey: subject.queryKey, queryFn: subject.load });

  const done = () => {
    // The member's panels behind this one show the new verification, their areas and their services.
    void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, memberId] });
    void queryClient.invalidateQueries({ queryKey: ['admin-member-kyc', adminId, memberId] });
    onClose();
  };

  return (
    <SidePanelShell title={t('Fill in the KYC and verify')} onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The details could not be fetched.')}</p>}
      {data && (
        <div className="pb-[24px]">
          <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
            {t('Fill in, on their behalf, exactly the four steps a partner fills in themselves. Once the terms are read and accepted at the end, they are verified at once and start getting orders.')}
          </p>
          <PartnerApplyForm subject={subject} info={data} onDone={done} />
        </div>
      )}
    </SidePanelShell>
  );
}
