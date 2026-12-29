'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Location01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { useAdminMember } from '@/hooks/useAdminMember';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { KycGender, MemberKyc, partnerKycService } from '@/services/partner-kyc.service';
import { KycDraft, STEPS, STEP_NUMBERS, emptyKycDraft, kycMissingByStep, localPhone } from '../../kyc/kyc-draft';
import { PartnerTermsView } from '../../kyc/PartnerTermsView';
import { StepBar } from '../../kyc/StepBar';
import { ContactsStep } from '../../kyc/steps/ContactsStep';
import { DocumentsStep } from '../../kyc/steps/DocumentsStep';
import { PersonalStep } from '../../kyc/steps/PersonalStep';
import { partnerTermsService } from '@/services/partner-terms.service';

import { LoadingState } from '@/components/ui/BrandLoader';
type Area = { districtId: number; upazilaId: number; name?: string | null };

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
          onDone={onClose}
        />
      )}
    </SidePanelShell>
  );
}

function FillForm({ adminId, memberId, info, initialAreas, onDone }: { adminId: string; memberId: string; info: MemberKyc; initialAreas: Area[]; onDone: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [draft, setDraftState] = useState<KycDraft>(() => draftFrom(info));
  const setDraft = (change: Partial<KycDraft>) => setDraftState((current) => ({ ...current, ...change }));
  const [areas, setAreas] = useState<Area[]>(initialAreas);
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  // The terms in force, fetched when they are about to be read (an admin may have changed them).
  const termsQuery = useQuery({ queryKey: ['partner-terms-current'], queryFn: partnerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  // The same four steps, with the same per-step checks, as the partner's own form.
  const missingByStep = kycMissingByStep(draft, areas.length > 0);
  const missing = missingByStep[draft.step];
  const isLast = draft.step === STEPS.length - 1;
  const canOpenStep = (index: number) => missingByStep.slice(0, index).every((items) => items.length === 0);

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
        Fill in, on their behalf, exactly the four steps a partner fills in themselves. Once the terms are read and accepted at the end, they are verified at once and start getting orders.
      </p>

      <StepBar current={draft.step} isDone={(index) => missingByStep[index].length === 0 && index < draft.step} canOpen={canOpenStep} onOpen={(step) => setDraft({ step })} />

      <h3 className="mt-[18px] text-[16px] font-semibold text-ink">
        {t('Step')} {STEP_NUMBERS[draft.step]}: {t(STEPS[draft.step])}
      </h3>
      {draft.step === 0 && <PersonalStep draft={draft} setDraft={setDraft} />}
      {draft.step === 1 && <DocumentsStep draft={draft} setDraft={setDraft} upload={(file) => partnerKycService.uploadForMember(memberId, file)} />}
      {draft.step === 2 && (
        <>
          <p className="mt-[4px] text-[12px] font-medium text-muted">{t('Choose the upazilas they will travel to for work. Only orders in that area go to them.')}</p>
          <AreaPicker areas={areas} onChange={setAreas} />
        </>
      )}
      {draft.step === 3 && <ContactsStep draft={draft} setDraft={setDraft} />}

      <div className="mt-[28px] flex items-center gap-[10px]">
        {draft.step > 0 && (
          <button type="button" onClick={() => setDraft({ step: draft.step - 1 })} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
            {t('Back')}
          </button>
        )}
        <button
          type="button"
          disabled={missing.length > 0}
          onClick={() => {
            if (!isLast) return setDraft({ step: draft.step + 1 });
            // Not saved yet: the terms come first, read and accepted every time.
            setHasAcceptedTerms(false);
            setIsReadingTerms(true);
          }}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isLast ? t('Terms and verify') : t('Next')}
        </button>
      </div>
      {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">Still needed: {missing.join(', ')}</p>}
    </div>
  );
}

/* The partner's work areas: pick a district, tick its upazilas; each chosen one shows as a removable chip. */
export function AreaPicker({ areas, onChange }: { areas: Area[]; onChange: (areas: Area[]) => void }) {
  const t = useT();
  const [districtId, setDistrictId] = useState<number | null>(null);
  const { districts, upazilas } = useLocationOptions(districtId);
  const isChosen = (upazilaId: number) => areas.some((area) => area.upazilaId === upazilaId);
  const toggle = (upazila: { id: number; districtId: number; bnName: string; name: string }) =>
    onChange(isChosen(upazila.id) ? areas.filter((area) => area.upazilaId !== upazila.id) : [...areas, { districtId: upazila.districtId, upazilaId: upazila.id, name: upazila.name }]);

  return (
    <>
      {areas.length > 0 && (
        <div className="mt-[10px] flex flex-wrap gap-[6px]">
          {areas.map((area) => (
            <span key={area.upazilaId} className="flex items-center gap-[4px] rounded-full bg-secondary px-[10px] py-[4px] text-[12px] font-semibold text-ink">
              {area.name ?? area.upazilaId}
              <button type="button" aria-label={t('Remove')} onClick={() => onChange(areas.filter((item) => item.upazilaId !== area.upazilaId))} className="cursor-pointer">
                <HugeiconsIcon icon={Cancel01Icon} size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <OrderSelect
        icon={Location01Icon}
        placeholder={t('Choose a district')}
        value={districtId ? String(districtId) : ''}
        options={districts.map((item) => ({ value: String(item.id), label: item.name }))}
        onChange={(value) => setDistrictId(value ? Number(value) : null)}
      />
      {districtId && (
        <div className="mt-[10px] grid max-h-[200px] grid-cols-2 gap-[6px] overflow-y-auto rounded-[10px] border border-line bg-white p-[10px]">
          {upazilas.map((upazila) => (
            <label key={upazila.id} className="flex cursor-pointer items-center gap-[6px] text-[13px] font-medium text-ink">
              <input type="checkbox" checked={isChosen(upazila.id)} onChange={() => toggle(upazila)} className="size-[16px] accent-primary" />
              {upazila.name}
            </label>
          ))}
        </div>
      )}
      {areas.length === 0 && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">{t('Choose at least one upazila.')}</p>}
    </>
  );
}
