'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { LoadingState } from '@/components/ui/BrandLoader';
import { adminMembersService } from '@/services/admin-members.service';
import { partnerKycService } from '@/services/partner-kyc.service';
import { apiErrorMessage } from '@/lib/api-error';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { PartnerApplyForm } from '../../kyc/PartnerApplyForm';
import { memberSubject } from '../../kyc/kyc-subject';

/** 11 digits starting with 01, as the app asks for everywhere; sent as +8801XXXXXXXXX. */
const isBdPhone = (local: string) => /^01[3-9]\d{8}$/.test(local);

/*
 * Add a partner, from the office's Support list, or give a specialist a partner side ("Switch to Partner").
 *
 * The form itself is the partner's own application form and nothing else (owner, 2026-12-30): the same four
 * steps, the same tabs, the same work areas and services, the same rules. The office has only one thing to say
 * that a partner never does — the number the account is made with — so that is asked first, on its own, before
 * the form opens. From there the number is the account's login, shown inside the form exactly as a partner sees
 * their own.
 */
/** An account that already exists and is being given a partner side ("Switch to Partner" on a specialist). */
export interface ExistingMember {
  userId: string;
  /** +8801XXXXXXXXX, as the account was made with. */
  mobileNumber: string;
  name: string | null;
}

export function AdminAddPartnerPanel({ adminId, onClose, existing, title = 'Add partner' }: { adminId: string; onClose: () => void; existing?: ExistingMember; title?: string }) {
  const t = useT();
  // The account the form is written to: the one they already have, or the one the number below makes.
  const [memberId, setMemberId] = useState<string | null>(existing?.userId ?? null);

  return (
    <SidePanelShell title={t(title)} onClose={onClose}>
      <div className="pb-[24px]">
        {memberId ? (
          <PartnerForm adminId={adminId} memberId={memberId} isExisting={Boolean(existing)} onClose={onClose} />
        ) : (
          <NewAccountStep adminId={adminId} onCreated={setMemberId} />
        )}
      </div>
    </SidePanelShell>
  );
}

/* The one thing the office says and a partner never does: the number they will log in with. */
function NewAccountStep({ adminId, onCreated }: { adminId: string; onCreated: (memberId: string) => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const create = async () => {
    if (isCreating || !isBdPhone(phone)) return;
    setIsCreating(true);
    try {
      const created = await adminMembersService.createMember('PARTNER', { mobileNumber: `+88${phone}` });
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      toast.success(translate('The account was created. Now fill in their form.'));
      onCreated(created.id);
    } catch (error) {
      toast.error(apiErrorMessage(error, translate('The account could not be created.')));
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <>
      <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
        {t('The partner logs in with an OTP on this number. Next their application form opens — the very same form a partner fills in themselves — and you fill all of it in for them.')}
      </p>
      <div className="mt-[16px]">
        <PhoneNumberField value={phone} onChange={setPhone} />
      </div>
      <button
        type="button"
        disabled={!isBdPhone(phone) || isCreating}
        onClick={() => void create()}
        className="mt-[24px] h-[40px] w-full cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
      >
        {isCreating ? t('Creating...') : t('Continue')}
      </button>
    </>
  );
}

/* From here on it is the partner's own form, written to their account. */
function PartnerForm({ adminId, memberId, isExisting, onClose }: { adminId: string; memberId: string; isExisting: boolean; onClose: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const selectMember = useSupportChatStore((state) => state.select);
  const subject = memberSubject(memberId);
  const { data, isLoading, isError } = useQuery({
    queryKey: subject.queryKey,
    // Someone who already has an account needs a partner side opened before their form can be filled in; it is
    // the same upsert `apply` does for a client, so asking again is safe. Their own role does not change.
    queryFn: isExisting ? () => partnerKycService.applyForMember(memberId) : subject.load,
  });

  const done = () => {
    void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
    void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, memberId] });
    void queryClient.invalidateQueries({ queryKey: ['admin-member-kyc', adminId, memberId] });
    if (!isExisting && data) selectMember({ id: memberId, role: 'PARTNER', name: data.accountName || data.accountPhone || "", roleLabel: 'Partner', photo: null });
    onClose();
  };

  return (
    <>
      {isLoading && <LoadingState />}
      {isError && <p className="mt-[12px] text-[14px] font-medium text-[#d64545]">{t('The details could not be fetched.')}</p>}
      {data && <PartnerApplyForm subject={subject} info={data} onDone={done} />}
    </>
  );
}
