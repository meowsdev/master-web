'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Store01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { adminMembersService } from '@/services/admin-members.service';
import { KycGender, partnerKycService } from '@/services/partner-kyc.service';
import { partnerTermsService } from '@/services/partner-terms.service';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { AreaPicker } from '../member/AdminKycFillPanel';
import { KycDraft, STEPS, STEP_NUMBERS, emptyKycDraft, kycMissingByStep } from '../../kyc/kyc-draft';
import { PartnerTermsView } from '../../kyc/PartnerTermsView';
import { StepBar } from '../../kyc/StepBar';
import { ContactsStep } from '../../kyc/steps/ContactsStep';
import { DocumentsStep } from '../../kyc/steps/DocumentsStep';
import { PersonalStep } from '../../kyc/steps/PersonalStep';

type Area = { districtId: number; upazilaId: number; name?: string | null };

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** 11 digits starting with 01, as the app asks for everywhere; sent as +8801XXXXXXXXX. */
const isBdPhone = (local: string) => /^01[3-9]\d{8}$/.test(local);

/*
 * Add partner, from the admin's or counselor's Support list: the very same form a client gets when they press
 * "Switch to Partner" — the same four steps and the same partner terms at the end — with one difference: here the
 * office types the phone number, instead of it being the login number (owner, 2026-12-10).
 *
 * The account itself is made when step 1 is done, because the NID pictures of step 2 are uploaded onto it. After that
 * the number is shown but locked: it is the account's identity. Saving at the end fills in the whole KYC and verifies
 * it at once, so the partner can start working.
 */
/** An account that already exists and is being given a partner side ("Switch to Partner" on a specialist). */
export interface ExistingMember {
  userId: string;
  /** +8801XXXXXXXXX, as the account was made with. */
  mobileNumber: string;
  name: string | null;
  districtId?: number | null;
  upazilaId?: number | null;
  /** Their saved address, which starts the NID address line. */
  addressDetail?: string | null;
}

export function AdminAddPartnerPanel({ adminId, onClose, existing, title = 'Add partner' }: { adminId: string; onClose: () => void; existing?: ExistingMember; title?: string }) {
  const t = useT();
  const queryClient = useQueryClient();
  const selectMember = useSupportChatStore((state) => state.select);
  const [draft, setDraftState] = useState<KycDraft>(() => ({
    ...emptyKycDraft(existing?.mobileNumber ?? null),
    // What the office already knows about them is filled in; the rest is typed here.
    fullName: existing?.name ?? '',
    districtId: existing?.districtId ?? null,
    upazilaId: existing?.upazilaId ?? null,
    addressDetail: existing?.addressDetail ?? '',
  }));
  const setDraft = (change: Partial<KycDraft>) => setDraftState((current) => ({ ...current, ...change }));
  const [companyName, setCompanyName] = useState('');
  const [areas, setAreas] = useState<Area[]>([]);
  // The account. Already there when an existing member is being made a partner; otherwise made after step 1.
  const [memberId, setMemberId] = useState<string | null>(existing?.userId ?? null);
  // Their partner side has to exist before step 2's pictures can be uploaded onto it.
  const [hasPartnerSide, setHasPartnerSide] = useState(!existing);
  const [isCreating, setIsCreating] = useState(false);
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const termsQuery = useQuery({ queryKey: ['partner-terms-current'], queryFn: partnerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  const missingByStep = kycMissingByStep(draft, areas.length > 0);
  // Step 1 also needs the number, which the partner's own form never asks for.
  const stepMissing = (index: number) => (index === 0 && !isBdPhone(draft.contactPhone) ? ['Phone number', ...missingByStep[0]] : missingByStep[index]);
  const missing = stepMissing(draft.step);
  const isLast = draft.step === STEPS.length - 1;
  const canOpenStep = (index: number) => Array.from({ length: index }, (_, step) => stepMissing(step)).every((items) => items.length === 0);

  /**
   * Step 1 done: the account (or, for someone who already has one, their partner side) is made, so the pictures of
   * step 2 have somewhere to go.
   */
  const createAccount = async () => {
    if (isCreating) return false;
    if (existing) {
      if (hasPartnerSide) return true;
      setIsCreating(true);
      try {
        await partnerKycService.applyForMember(existing.userId);
        setHasPartnerSide(true);
        return true;
      } catch (error) {
        toast.error(apiError(error, translate('The partner side could not be opened.')));
        return false;
      } finally {
        setIsCreating(false);
      }
    }
    if (memberId) return true;
    setIsCreating(true);
    try {
      const created = await adminMembersService.createMember('PARTNER', {
        mobileNumber: `+88${draft.contactPhone}`,
        name: draft.fullName.trim(),
        ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
        ...(draft.districtId !== null && draft.upazilaId !== null ? { districtId: draft.districtId, upazilaId: draft.upazilaId } : {}),
      });
      setMemberId(created.id);
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      toast.success(translate('The account was created. Fill in the remaining steps.'));
      return true;
    } catch (error) {
      toast.error(apiError(error, translate('The account could not be created.')));
      return false;
    } finally {
      setIsCreating(false);
    }
  };

  const verify = useMutation({
    mutationFn: () =>
      partnerKycService.verifyForMember(memberId!, {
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
        // Read with the partner and accepted on their behalf, exactly as they accept before their own send.
        acceptTerms: true,
        termsVersion: String(termsQuery.data?.version ?? ''),
      }),
    onSuccess: () => {
      toast.success(existing ? t('The partner side was created and verified.') : t('The partner was added and verified, and now gets orders.'));
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, memberId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-kyc', adminId, memberId] });
      if (memberId && !existing) selectMember({ id: memberId, role: 'PARTNER', name: draft.fullName.trim() || `+88${draft.contactPhone}`, roleLabel: 'Partner', photo: null });
      onClose();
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

  if (isReadingTerms)
    return (
      <SidePanelShell title={t(title)} onClose={onClose}>
        <PartnerTermsView
          terms={termsQuery.data ?? null}
          isLoadingTerms={termsQuery.isLoading}
          hasAccepted={hasAcceptedTerms}
          onAcceptedChange={setHasAcceptedTerms}
          isSending={verify.isPending}
          onBack={() => setIsReadingTerms(false)}
          onConfirm={() => verify.mutate()}
          confirmLabel={t('Save and verify')}
          intro="Read the terms below out to the partner. If they agree, tick the box and save."
          acceptLabel="The partner has been told these terms and accepts them. Their work and conduct are their own responsibility."
        />
      </SidePanelShell>
    );

  return (
    <SidePanelShell title={t(title)} onClose={onClose}>
      <div className="pb-[24px]">
        <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
          {existing
            ? 'Fill in here, on their behalf, exactly the four steps a partner fills in when they press “Switch to Partner”. What is already known is filled in; complete the rest. Once the terms are accepted at the end, their partner side is verified, and they enter as a partner themselves through Switch Account.'
            : 'Fill in here, on their behalf, exactly the four steps a partner fills in when they press “Switch to Partner”. Only the phone number is written by you here. Once the terms are accepted at the end, they are verified at once.'}
        </p>

        <StepBar current={draft.step} isDone={(index) => stepMissing(index).length === 0 && index < draft.step} canOpen={canOpenStep} onOpen={(step) => setDraft({ step })} />

        <h3 className="mt-[18px] text-[16px] font-semibold text-ink">
          {t('Step')} {STEP_NUMBERS[draft.step]}: {t(STEPS[draft.step])}
        </h3>

        {draft.step === 0 && (
          <>
            <PersonalStep draft={draft} setDraft={setDraft} editablePhone isPhoneLocked={memberId !== null} />
            <OrderField icon={Store01Icon}>
              <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} maxLength={120} placeholder={t('Company / shop name (if any)')} className={fieldControlClass} />
            </OrderField>
          </>
        )}
        {draft.step === 1 && memberId && hasPartnerSide && <DocumentsStep draft={draft} setDraft={setDraft} upload={(file) => partnerKycService.uploadForMember(memberId, file)} />}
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
            disabled={missing.length > 0 || isCreating}
            onClick={async () => {
              // Leaving step 1 for the first time makes the account; the pictures of step 2 go onto it.
              if (draft.step === 0 && !(await createAccount())) return;
              if (!isLast) return setDraft({ step: draft.step + 1 });
              setHasAcceptedTerms(false);
              setIsReadingTerms(true);
            }}
            className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {isCreating ? 'Creating...' : isLast ? t('Terms and verify') : t('Next')}
          </button>
        </div>
        {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">Still needed: {missing.join(', ')}</p>}
      </div>
    </SidePanelShell>
  );
}
