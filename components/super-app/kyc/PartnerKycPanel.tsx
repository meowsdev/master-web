'use client';

import { useEffect, useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { create } from 'zustand';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { usePartnerAreas, useSavePartnerAreas } from '@/hooks/usePartnerAreas';
import { useSavePartnerSkills } from '@/hooks/usePartnerSkills';
import { PartnerServiceArea } from '@/services/partner-areas.service';
import { KycGender, MyKyc, partnerKycService } from '@/services/partner-kyc.service';
import type { ServiceKind } from '@/types/catalog.types';
import { partnerTermsService } from '@/services/partner-terms.service';
import { apiErrorMessage } from '@/lib/api-error';
import { KycDraft, kycMissingByStep, localPhone, myKycQueryKey, startingDraft, STEP_NUMBERS, stepsFor, toDraftBody } from './kyc-draft';
import { PartnerTermsView } from './PartnerTermsView';
import { StepBar } from './StepBar';
import { ContactsStep } from './steps/ContactsStep';
import { DigitalSkillsStep } from './steps/DigitalSkillsStep';
import { DocumentsStep } from './steps/DocumentsStep';
import { PersonalStep } from './steps/PersonalStep';
import { PartnerAreasSection } from '@/components/modals/profile/PartnerAreasSection';
import { PartnerSkillsSection } from '@/components/modals/profile/PartnerSkillsSection';
import { serviceAssigneeService } from '@/services/service-assignee.service';
import { LoadingState } from '@/components/ui/BrandLoader';
import { PartnerKindTabs } from './PartnerKindTabs';


/*
 * The form being filled in, kept in memory only (never on the device) for this login, so closing the panel half
 * way and opening it again comes back to the same step with nothing lost. A reload starts again from the server.
 */
const useKycDraftStore = create<{ userId: string | null; draft: KycDraft | null; save: (userId: string, draft: KycDraft) => void; clear: () => void }>((set) => ({
  userId: null,
  draft: null,
  save: (userId, draft) => set({ userId, draft }),
  clear: () => set({ userId: null, draft: null }),
}));

/*
 * The partner's verification, on the right after login, in four steps that open one after another:
 * 1 personal details and the NID address, 2 NID number and pictures, 3 the areas they work in, 4 family numbers to
 * call when they cannot be reached, with a last look before sending. Sent for admin review; a rejection comes back
 * with the reason, to fix and send again. Approved: read-only.
 */
export function PartnerKycPanel({ userId, onClose }: { userId: string; onClose: () => void }) {
  const t = useT();
  const { data, isLoading, isError } = useQuery({ queryKey: myKycQueryKey(userId), queryFn: partnerKycService.getMine });

  return (
    <SidePanelShell title={t('Verification (KYC)')} onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The details could not be loaded, please try again in a little while.')}</p>}
      {data && (
        <div className="pb-[24px]">
          {data.kyc?.status === 'APPROVED' ? <ApprovedSummary info={data} /> : <KycWizard key={data.kyc?.submittedAt ?? 'new'} userId={userId} info={data} onSent={onClose} />}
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

function KycWizard({ userId, info, onSent }: { userId: string; info: MyKyc; onSent: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  // The draft of this login if there is one (the panel was closed half way), else a fresh one. Read once on open,
  // not subscribed to: the wizard owns the draft while it is open.
  const [draft, setDraftState] = useState<KycDraft>(() => {
    const saved = useKycDraftStore.getState();
    return saved.userId === userId && saved.draft ? { ...saved.draft, contactPhone: localPhone(info.accountPhone) } : startingDraft(info);
  });
  const setDraft = (change: Partial<KycDraft>) => setDraftState((current) => ({ ...current, ...change }));
  // Kept for a reopen after every change, once the render is done (never while rendering).
  useEffect(() => {
    useKycDraftStore.getState().save(userId, draft);
  }, [userId, draft]);
  // Which of the two kinds of partner this is: it decides step 3 and what has to be filled in there. It is the
  // applicant's own choice, made on the tabs at step 3 (owner, 2026-12-17), and kept on the partner profile.
  const kind: ServiceKind = info.kind ?? 'HOME';
  const changeKind = useMutation({
    mutationFn: (next: ServiceKind) => partnerKycService.apply(next),
    onSuccess: (result) => queryClient.setQueryData(myKycQueryKey(userId), result),
    onError: (error) => toast.error(apiErrorMessage(error, translate('That could not be changed, please try again.'))),
  });
  // Each step's own Save: what is typed stays on the server, so the applicant can stop here and carry on later.
  const saveDraft = useMutation({
    mutationFn: () => partnerKycService.saveDraft(toDraftBody(draft)),
    onSuccess: (result) => {
      queryClient.setQueryData(myKycQueryKey(userId), result);
      toast.success(translate('Saved. You can carry on later.'));
    },
    onError: (error) => toast.error(apiErrorMessage(error, translate('It could not be saved, please try again.'))),
  });

  const isDigital = kind === 'DIGITAL';
  const steps = stepsFor(kind);
  const { data: areas } = usePartnerAreas(userId, { enabled: !isDigital });
  /*
   * Step 3's two pickers have no Save of their own here (owner, 2026-12-29): what is ticked is held while the step
   * is open and saved by Next, like everything else on the form. Null = the step has not been opened yet, so what
   * the server holds is what counts.
   */
  const [pickedAreas, setPickedAreas] = useState<PartnerServiceArea[] | null>(null);
  const [pickedSkills, setPickedSkills] = useState<string[] | null>(null);
  const saveAreas = useSavePartnerAreas(userId, { quiet: true });
  const saveSkills = useSavePartnerSkills(userId, { quiet: true });
  const hasServiceAreas = pickedAreas ? pickedAreas.length > 0 : areas ? areas.length > 0 : info.hasServiceAreas;
  // A digital partner ticks the services they can do, in place of the areas they travel to.
  const { data: savedSkills } = useQuery({
    queryKey: ['partner-my-skills', userId],
    queryFn: serviceAssigneeService.getMySkills,
    enabled: isDigital,
  });
  const hasSkills = pickedSkills ? pickedSkills.length > 0 : (savedSkills?.length ?? 0) > 0;
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  // The terms in force, fetched when they are about to be read (an admin may have changed them).
  const termsQuery = useQuery({ queryKey: ['partner-terms-current'], queryFn: partnerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  // What each step still needs; a step's Next opens only once its list is empty.
  const missingByStep = kycMissingByStep(draft, hasServiceAreas, kind, hasSkills);
  const missing = missingByStep[draft.step];
  const isLast = draft.step === steps.length - 1;
  // A step can be reopened from the bar once every step before it is complete.
  const canOpenStep = (index: number) => missingByStep.slice(0, index).every((items) => items.length === 0);

  const submit = useMutation({
    mutationFn: () =>
      partnerKycService.submit({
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
        // A digital partner's profile is filled from these instead of work areas.
        ...(isDigital
          ? {
              bio: draft.bio.trim(),
              experienceYears: Number(draft.experienceYears || 0),
              portfolioLinks: draft.links.map((link) => link.trim()).filter(Boolean),
              ...(draft.cvLink.trim() ? { cvLink: draft.cvLink.trim() } : {}),
              ...(draft.cvFileKey ? { cvFileKey: draft.cvFileKey } : {}),
            }
          : {}),
        emergencyContacts: draft.contacts.map((contact) => ({ name: contact.name.trim(), relation: contact.relation, phone: contact.phone.trim() })),
        acceptTerms: true,
        termsVersion: String(termsQuery.data?.version ?? ''),
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(myKycQueryKey(userId), result);
      useKycDraftStore.getState().clear();
      toast.success(translate('Your verification was submitted. An admin will check it and let you know.'));
      onSent();
    },
    onError: (error) => {
      // The admin published new terms while the form was open: show those, to be read and accepted.
      if ((error as { response?: { status?: number } })?.response?.status === 409) {
        setHasAcceptedTerms(false);
        void termsQuery.refetch();
        toast.info(translate('The terms have changed. Read the new ones and accept them again.'));
        return;
      }
      toast.error(apiErrorMessage(error, translate('It could not be submitted.')));
    },
  });

  /*
   * Next: what this step holds is kept before the next one opens, so nothing is lost if the panel is closed there.
   * On step 3 that includes the work areas and the services ticked on it, which is why those pickers have no Save
   * of their own (owner, 2026-12-29). A save that fails stays on the step, with the reason already shown.
   */
  const [isMovingOn, setIsMovingOn] = useState(false);
  const goNext = async () => {
    if (isLast) {
      // Not sent yet: the terms come first, read and accepted every time.
      setHasAcceptedTerms(false);
      setIsReadingTerms(true);
      return;
    }
    setIsMovingOn(true);
    try {
      if (draft.step === 2) {
        if (!isDigital && pickedAreas) await saveAreas.mutateAsync(pickedAreas);
        if (pickedSkills) await saveSkills.mutateAsync(pickedSkills);
      }
      await saveDraft.mutateAsync();
      setDraft({ step: draft.step + 1 });
    } catch {
      // The failed save has already said what went wrong; the step stays open to try again.
    } finally {
      setIsMovingOn(false);
    }
  };

  /*
   * After step 4: the partner terms, not a numbered step. Only the text, read through, then "I have read and
   * accept" and Submit & Confirm, which is what actually sends the verification.
   */
  if (isReadingTerms) {
    return (
      <PartnerTermsView
        terms={termsQuery.data ?? null}
        isLoadingTerms={termsQuery.isLoading}
        hasAccepted={hasAcceptedTerms}
        onAcceptedChange={setHasAcceptedTerms}
        isSending={submit.isPending}
        onBack={() => setIsReadingTerms(false)}
        onConfirm={() => submit.mutate()}
      />
    );
  }

  return (
    <>
      <StepBar steps={steps} current={draft.step} isDone={(index) => missingByStep[index].length === 0 && index < draft.step} canOpen={canOpenStep} onOpen={(step) => setDraft({ step })} />

      <h3 className="mt-[24px] text-[15px] font-semibold text-ink">
        {t('Step')} {STEP_NUMBERS[draft.step]}: {t(steps[draft.step])}
      </h3>
      {draft.step === 0 && <PersonalStep draft={draft} setDraft={setDraft} />}
      {draft.step === 1 && <DocumentsStep draft={draft} setDraft={setDraft} isMine accountPhoto={info.accountPhoto ?? null} />}
      {draft.step === 2 && (
        <>
          {/* Home & Field or Digital: everything before this step is the same for both (owner, 2026-12-17). */}
          <PartnerKindTabs kind={kind} isChanging={changeKind.isPending} onChange={(next) => changeKind.mutate(next)} />
          {isDigital ? (
            <DigitalSkillsStep userId={userId} draft={draft} setDraft={setDraft} onSkillsChange={setPickedSkills} />
          ) : (
            <>
              <div className="mt-[8px]">
                <PartnerAreasSection userId={userId} showSaveButton={false} onSelectionChange={setPickedAreas} />
              </div>
              {/* And what they can do, Home & Field categories only (owner, 2026-12-12). Neither has a Save of
                  its own: Next saves both with the rest of the form. */}
              <PartnerSkillsSection userId={userId} kind="HOME" showSaveButton={false} onSelectionChange={setPickedSkills} />
            </>
          )}
        </>
      )}
      {draft.step === 3 && <ContactsStep draft={draft} setDraft={setDraft} />}

      <div className="mt-[28px] flex items-center gap-[10px]">
        {draft.step > 0 && (
          <button type="button" onClick={() => setDraft({ step: draft.step - 1 })} className="h-[40px] w-[104px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink">
            {t('Back')}
          </button>
        )}
        <button
          type="button"
          disabled={saveDraft.isPending}
          onClick={() => saveDraft.mutate()}
          className="h-[40px] w-[104px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint"
        >
          {saveDraft.isPending ? t('Saving...') : t('Save')}
        </button>
        <button
          type="button"
          disabled={missing.length > 0 || isMovingOn}
          onClick={() => void goNext()}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint"
        >
          {isMovingOn ? t('Saving...') : isLast ? (info.kyc ? t('Submit again') : t('Submit')) : t('Next')}
        </button>
      </div>
      {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">{t('Still needed:')} {missing.map((item) => t(item)).join(', ')}</p>}
    </>
  );
}
