'use client';

import { useEffect, useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { create } from 'zustand';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePartnerAreas, useSavePartnerAreas } from '@/hooks/usePartnerAreas';
import { useSavePartnerSkills } from '@/hooks/usePartnerSkills';
import { PartnerServiceArea } from '@/services/partner-areas.service';
import { KycGender, MyKyc, partnerKycService } from '@/services/partner-kyc.service';
import { serviceAssigneeService } from '@/services/service-assignee.service';
import type { ServiceKind } from '@/types/catalog.types';
import { partnerTermsService } from '@/services/partner-terms.service';
import { apiErrorMessage } from '@/lib/api-error';
import { KycDraft, kycMissingByStep, localPhone, startingDraft, stepsFor, toDraftBody } from './kyc-draft';
import { KycSubject } from './kyc-subject';
import { PartnerTermsView } from './PartnerTermsView';
import { KycStepsForm } from './KycStepsForm';
import { DigitalSkillsStep } from './steps/DigitalSkillsStep';
import { PartnerAreasSection } from '@/components/modals/profile/PartnerAreasSection';
import { PartnerSkillsSection } from '@/components/modals/profile/PartnerSkillsSection';
import { PartnerKindTabs } from './PartnerKindTabs';

/*
 * The form being filled in, kept in memory only (never on the device) for this account, so closing the panel half
 * way and opening it again comes back to the same step with nothing lost. A reload starts again from the server.
 */
const useKycDraftStore = create<{ userId: string | null; draft: KycDraft | null; save: (userId: string, draft: KycDraft) => void; clear: () => void }>((set) => ({
  userId: null,
  draft: null,
  save: (userId, draft) => set({ userId, draft }),
  clear: () => set({ userId: null, draft: null }),
}));

/*
 * The one partner application form in the app (owner, 2026-12-30). Four steps that open one after another:
 * 1 personal details and the NID address, 2 NID number, company and pictures, 3 Home & Field or Digital and what
 * that kind is asked (work areas and services, or skills, links and a CV), 4 family numbers to call when they
 * cannot be reached — then the partner terms, read and accepted, which is what sends it.
 *
 * Who is filling it in changes nothing on screen: `subject` says whose account it is written to and what the last
 * button does (see kyc-subject.ts). A person sending their own waits for the office to approve it; the office
 * filling one in for somebody verifies it as it saves. Everything asked, and every rule, is the same for both.
 */
export function PartnerApplyForm({ subject, info, onDone }: { subject: KycSubject; info: MyKyc; onDone: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const { userId, isMine } = subject;
  const forMember = !isMine;
  // The draft of this account if there is one (the panel was closed half way), else a fresh one. Read once on
  // open, not subscribed to: the form owns the draft while it is open.
  const [draft, setDraftState] = useState<KycDraft>(() => {
    const saved = useKycDraftStore.getState();
    return saved.userId === userId && saved.draft ? { ...saved.draft, contactPhone: localPhone(info.accountPhone) } : startingDraft(info);
  });
  const setDraft = (change: Partial<KycDraft>) => setDraftState((current) => ({ ...current, ...change }));
  // Kept for a reopen after every change, once the render is done (never while rendering).
  useEffect(() => {
    useKycDraftStore.getState().save(userId, draft);
  }, [userId, draft]);

  // Which of the two kinds of partner this is: it decides step 3 and what has to be filled in there. Picked on
  // the tabs at step 3 (owner, 2026-12-17), and kept on the partner profile.
  const kind: ServiceKind = info.kind ?? 'HOME';
  const changeKind = useMutation({
    mutationFn: (next: ServiceKind) => subject.setKind(next),
    onSuccess: (result) => queryClient.setQueryData(subject.queryKey, result),
    onError: (error) => toast.error(apiErrorMessage(error, translate('That could not be changed, please try again.'))),
  });
  // Each step's own Save: what is typed stays on the server, so it can be stopped here and carried on later.
  const saveDraft = useMutation({
    mutationFn: () => subject.saveDraft(toDraftBody(draft)),
    onSuccess: (result) => {
      queryClient.setQueryData(subject.queryKey, result);
      toast.success(translate('Saved. You can carry on later.'));
    },
    onError: (error) => toast.error(apiErrorMessage(error, translate('It could not be saved, please try again.'))),
  });

  /*
   * "Submit again" only once one was really sent (owner, 2026-12-29): every step saves a draft, so a first-time
   * applicant has a kyc row from step 1 onwards. Only `submittedAt` says they have applied before.
   */
  const hasAppliedBefore = Boolean(info.kyc?.submittedAt);
  const isDigital = kind === 'DIGITAL';
  const steps = stepsFor(kind);
  const { data: areas } = usePartnerAreas(userId, { enabled: !isDigital, forMember });
  /*
   * Step 3's two pickers have no Save of their own (owner, 2026-12-29): what is ticked is held while the step is
   * open and saved by Next, like everything else on the form. Null = the step has not been opened yet, so what
   * the server holds is what counts.
   */
  const [pickedAreas, setPickedAreas] = useState<PartnerServiceArea[] | null>(null);
  const [pickedSkills, setPickedSkills] = useState<string[] | null>(null);
  const saveAreas = useSavePartnerAreas(userId, { quiet: true, forMember });
  const saveSkills = useSavePartnerSkills(userId, { quiet: true, forMember });
  const hasServiceAreas = pickedAreas ? pickedAreas.length > 0 : areas ? areas.length > 0 : (info.hasServiceAreas ?? false);
  // A digital partner ticks the services they can do, in place of the areas they travel to. Asked for only
  // then, so a Home & Field form sends no request it has no use for.
  const { data: savedSkills } = useQuery({
    queryKey: ['partner-my-skills', userId],
    queryFn: () => (forMember ? partnerKycService.memberSkills(userId) : serviceAssigneeService.getMySkills()),
    enabled: isDigital,
  });
  const hasSkills = pickedSkills ? pickedSkills.length > 0 : (savedSkills?.length ?? 0) > 0;
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  // The terms in force, fetched when they are about to be read (an admin may have changed them).
  const termsQuery = useQuery({ queryKey: ['partner-terms-current'], queryFn: partnerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  // What each step still needs; a step's Next opens only once its list is empty. The office is held to exactly
  // the same list: nothing may be skipped because an admin is typing it (owner, 2026-12-30).
  const missingByStep = kycMissingByStep(draft, hasServiceAreas, kind, hasSkills);
  const isLast = draft.step === steps.length - 1;

  const send = useMutation({
    mutationFn: () =>
      subject.finish({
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
        // Read just before sending, by the partner or with them, and accepted every time.
        acceptTerms: true,
        termsVersion: String(termsQuery.data?.version ?? ''),
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(subject.queryKey, result);
      useKycDraftStore.getState().clear();
      toast.success(isMine ? translate('Your verification was submitted. An admin will check it and let you know.') : translate('The form is filled in and verified. The partner now gets orders.'));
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
      toast.error(apiErrorMessage(error, isMine ? translate('It could not be submitted.') : translate('It could not be saved.')));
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
   * After step 4: the partner terms, not a numbered step. Only the text, read through, then the acceptance box
   * and the button that actually sends it. The office reads them out to the partner and ticks with them.
   */
  if (isReadingTerms)
    return (
      <PartnerTermsView
        terms={termsQuery.data ?? null}
        isLoadingTerms={termsQuery.isLoading}
        hasAccepted={hasAcceptedTerms}
        onAcceptedChange={setHasAcceptedTerms}
        isSending={send.isPending}
        onBack={() => setIsReadingTerms(false)}
        onConfirm={() => send.mutate()}
        {...(isMine
          ? {}
          : {
              confirmLabel: t('Save and verify'),
              intro: 'Read the terms below out to the partner. If they agree, tick the box and save.',
              acceptLabel: 'The partner has been told these terms and accepts them. Their work and conduct are their own responsibility.',
            })}
      />
    );

  return (
    <KycStepsForm
      draft={draft}
      setDraft={setDraft}
      steps={steps}
      missingByStep={missingByStep}
      upload={subject.upload}
      isMine={isMine}
      accountPhoto={info.accountPhoto ?? null}
      areasStep={
        <>
          {/* Home & Field or Digital: everything before this step is the same for both (owner, 2026-12-17). */}
          <PartnerKindTabs kind={kind} isChanging={changeKind.isPending} onChange={(next) => changeKind.mutate(next)} />
          {isDigital ? (
            <DigitalSkillsStep userId={userId} draft={draft} setDraft={setDraft} uploadCv={subject.uploadCv} forMember={forMember} onSkillsChange={setPickedSkills} />
          ) : (
            <>
              <div className="mt-[8px]">
                <PartnerAreasSection userId={userId} kind="HOME" showSaveButton={false} forMember={forMember} onSelectionChange={setPickedAreas} />
              </div>
              {/* And what they can do, Home & Field categories only (owner, 2026-12-12). Neither has a Save of
                  its own: Next saves both with the rest of the form. */}
              <PartnerSkillsSection userId={userId} kind="HOME" showSaveButton={false} forMember={forMember} onSelectionChange={setPickedSkills} />
            </>
          )}
        </>
      }
      onBack={() => setDraft({ step: draft.step - 1 })}
      onNext={() => void goNext()}
      onSave={() => saveDraft.mutate()}
      isSaving={saveDraft.isPending}
      isMovingOn={isMovingOn}
      nextLabel={isLast ? (isMine ? (hasAppliedBefore ? t('Submit again') : t('Submit')) : t('Terms and verify')) : t('Next')}
    />
  );
}
