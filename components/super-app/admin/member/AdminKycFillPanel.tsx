'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { useAdminMember } from '@/hooks/useAdminMember';
import { KycGender, MemberKyc, partnerKycService } from '@/services/partner-kyc.service';
import { KycDraft, STEPS, emptyKycDraft, kycMissingByStep, localPhone } from '../../kyc/kyc-draft';
import { PartnerTermsView } from '../../kyc/PartnerTermsView';
import { KycStepsForm } from '../../kyc/KycStepsForm';
import { AdminAreaPicker, PickedArea } from '../../kyc/AdminAreaPicker';
import { partnerTermsService } from '@/services/partner-terms.service';

import { LoadingState } from '@/components/ui/BrandLoader';

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** The form started from what the partner already sent (if anything), else empty with their login number. */
function draftFrom(info: MemberKyc): KycDraft {
  const kyc = info.kyc;
  const empty = emptyKycDraft(info.mobileNumber);
  if (!kyc) return { ...empty, fullName: info.accountName ?? '' };
  return {
    ...empty,
    fullName: kyc.fullName ?? info.accountName ?? '',
    fatherName: kyc.fatherName ?? '',
    motherName: kyc.motherName ?? '',
    gender: kyc.gender ?? '',
    districtId: kyc.districtId,
    upazilaId: kyc.upazilaId,
    postCode: kyc.postCode ?? '',
    addressDetail: kyc.addressDetail ?? '',
    nidNumber: kyc.nidNumber ?? '',
    tradeLicenseNo: kyc.tradeLicenseNo ?? '',
    nidFrontKey: kyc.nidFrontUrl ?? '',
    nidBackKey: kyc.nidBackUrl ?? '',
    selfieKey: kyc.selfieUrl ?? '',
    contacts: kyc.emergencyContacts.length ? kyc.emergencyContacts.map((contact) => ({ ...contact, phone: localPhone(contact.phone) })) : empty.contacts,
  };
}

/*
 * Admin: fill in a partner's whole KYC and verify it at once, e.g. to get them working before they have opened the
 * app. The same fields and checks as the partner's own form, the pictures uploaded on their behalf (they are the
 * partner's files), and the areas they work in. Saved as approved; the partner reads and accepts the partner terms
 * themselves on their first visit.
 */
export function AdminKycFillPanel({ adminId, memberId, onClose }: { adminId: string; memberId: string; onClose: () => void }) {
  const t = useT();
  const { data: member } = useAdminMember(adminId, memberId);
  const { data: info, isLoading, isError } = useQuery({ queryKey: ['admin-member-kyc', adminId, memberId], queryFn: () => partnerKycService.getForMember(memberId) });

  return (
    <SidePanelShell title={t('Fill in the KYC and verify')} onClose={onClose}>
      {(isLoading || !member) && !isError && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The details could not be fetched.')}</p>}
      {info && member && (
        <FillForm
          adminId={adminId}
          memberId={memberId}
          info={info}
          initialAreas={(member.partner?.areas ?? []).map(({ districtId, upazilaId, name }) => ({ districtId, upazilaId, name }))}
          isDigital={member.partner?.kind === 'DIGITAL'}
          onDone={onClose}
        />
      )}
    </SidePanelShell>
  );
}

function FillForm({
  adminId,
  memberId,
  info,
  initialAreas,
  isDigital,
  onDone,
}: {
  adminId: string;
  memberId: string;
  info: MemberKyc;
  initialAreas: PickedArea[];
  /** A digital partner takes orders from anywhere, so step 3 asks for no area (owner, 2026-12-29). */
  isDigital: boolean;
  onDone: () => void;
}) {
  const t = useT();
  const queryClient = useQueryClient();
  const [draft, setDraftState] = useState<KycDraft>(() => draftFrom(info));
  const setDraft = (change: Partial<KycDraft>) => setDraftState((current) => ({ ...current, ...change }));
  const [areas, setAreas] = useState<PickedArea[]>(initialAreas);
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  // The terms in force, fetched when they are about to be read (an admin may have changed them).
  const termsQuery = useQuery({ queryKey: ['partner-terms-current'], queryFn: partnerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  // The same four steps, with the same per-step checks, as the partner's own form.
  // Step 3 counts as done for a digital partner with no area at all: the server asks them for none either.
  const missingByStep = kycMissingByStep(draft, isDigital || areas.length > 0);
  const isLast = draft.step === STEPS.length - 1;

  const verify = useMutation({
    mutationFn: () =>
      partnerKycService.verifyForMember(memberId, {
        fullName: draft.fullName.trim(),
        fatherName: draft.fatherName.trim(),
        motherName: draft.motherName.trim(),
        gender: draft.gender as KycGender,
        postCode: draft.postCode,
        districtId: draft.districtId!,
        upazilaId: draft.upazilaId!,
        addressDetail: draft.addressDetail.trim(),
        nidNumber: draft.nidNumber.replace(/\s/g, ''),
        organizationName: draft.organizationName.trim(),
        nidFrontKey: draft.nidFrontKey,
        nidBackKey: draft.nidBackKey,
        selfieKey: draft.selfieKey,
        ...(draft.tradeLicenseNo.trim() ? { tradeLicenseNo: draft.tradeLicenseNo.trim() } : {}),
        emergencyContacts: draft.contacts.map((contact) => ({ name: contact.name.trim(), relation: contact.relation, phone: contact.phone.trim() })),
        serviceAreas: areas.map(({ districtId, upazilaId }) => ({ districtId, upazilaId })),
        // Accepted here, on the partner's behalf, exactly as the partner accepts before their own send.
        acceptTerms: true,
        termsVersion: String(termsQuery.data?.version ?? ''),
      }),
    onSuccess: () => {
      toast.success(translate('The KYC is filled in and verified. The partner now gets orders.'));
      void queryClient.invalidateQueries({ queryKey: ['admin-member-kyc', adminId, memberId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, memberId] });
      onDone();
    },
    onError: (error) => {
      // New terms were published while the form was open: show those, to be read and accepted.
      if ((error as { response?: { status?: number } })?.response?.status === 409) {
        setHasAcceptedTerms(false);
        void termsQuery.refetch();
        toast.info(translate('The terms have changed. Read the new ones and accept them again.'));
        return;
      }
      toast.error(apiError(error, translate('It could not be saved.')));
    },
  });

  /* After step 4: the partner terms, read with the partner and accepted on their behalf, then Save & verify. */
  if (isReadingTerms)
    return (
      <PartnerTermsView
        terms={termsQuery.data ?? null}
        isLoadingTerms={termsQuery.isLoading}
        hasAccepted={hasAcceptedTerms}
        onAcceptedChange={setHasAcceptedTerms}
        isSending={verify.isPending}
        onBack={() => setIsReadingTerms(false)}
        onConfirm={() => verify.mutate()}
        confirmLabel={t('Save and verify')}
        intro={t('Read the terms below out to the partner. If they agree, tick the box and save.')}
        acceptLabel={t('The partner has been told these terms and accepts them. Their work and conduct are their own responsibility.')}
      />
    );

  return (
    <div className="pb-[24px]">
      <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
        {t('Fill in, on their behalf, exactly the four steps a partner fills in themselves. Once the terms are read and accepted at the end, they are verified at once and start getting orders.')}
      </p>

      <KycStepsForm
        draft={draft}
        setDraft={setDraft}
        steps={STEPS}
        missingByStep={missingByStep}
        upload={(file) => partnerKycService.uploadForMember(memberId, file)}
        areasStep={
          isDigital ? (
            <p className="mt-[4px] text-[12px] font-medium leading-relaxed text-muted">{t('A digital partner works online, so no area is needed: orders reach them from anywhere.')}</p>
          ) : (
            <>
              <p className="mt-[4px] text-[12px] font-medium text-muted">{t('Choose the upazilas they will travel to for work. Only orders in that area go to them.')}</p>
              <AdminAreaPicker areas={areas} onChange={setAreas} />
            </>
          )
        }
        onBack={() => setDraft({ step: draft.step - 1 })}
        onNext={() => {
          if (!isLast) return setDraft({ step: draft.step + 1 });
          // Not saved yet: the terms come first, read and accepted every time.
          setHasAcceptedTerms(false);
          setIsReadingTerms(true);
        }}
        nextLabel={isLast ? t('Terms and verify') : t('Next')}
      />
    </div>
  );
}
