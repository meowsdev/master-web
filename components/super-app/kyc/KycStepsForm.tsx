'use client';

import { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { KycDraft, KycUpload, STEP_NUMBERS } from './kyc-draft';
import { StepBar } from './StepBar';
import { ContactsStep } from './steps/ContactsStep';
import { DocumentsStep } from './steps/DocumentsStep';
import { PersonalStep } from './steps/PersonalStep';

/*
 * The partner verification form itself: the step bar, the four steps and the buttons under them.
 *
 * There are three ways into this form -- the partner's own (PartnerKycPanel), the office filling it in for a member
 * (AdminKycFillPanel) and the office adding a partner from scratch (AdminAddPartnerPanel) -- and all three used to
 * carry their own copy of this markup, which is how they drifted apart: one grew the Home & Field / Digital tabs
 * and the others did not (owner, 2026-12-29). The form lives here now, once, so a change to it reaches all three.
 *
 * What genuinely differs stays with the caller: who the pictures are uploaded for (`upload`), what step 3 holds
 * (`areasStep` -- the partner picks through their own "my areas" API, the office through a picker that saves with
 * the rest of the form), and what the last button does.
 */
export function KycStepsForm({
  draft,
  setDraft,
  steps,
  missingByStep,
  upload,
  isMine = false,
  accountPhoto,
  editablePhone,
  isPhoneLocked,
  personalExtra,
  areasStep,
  onBack,
  onNext,
  onSave,
  isSaving = false,
  isMovingOn = false,
  nextLabel,
}: {
  draft: KycDraft;
  setDraft: (change: Partial<KycDraft>) => void;
  /** The four step names: Home & Field or Digital (`stepsFor`). */
  steps: readonly string[];
  /** What each step still needs, in the form's own words (`kycMissingByStep`). */
  missingByStep: string[][];
  /** Where step 2's pictures go. Left out: the step waits (the office's account is not made yet). */
  upload?: KycUpload;
  /** The partner's own form, which may reuse their account photo for the selfie. */
  isMine?: boolean;
  accountPhoto?: string | null;
  /** The office typing a number for someone with no account yet; locked once the account exists. */
  editablePhone?: boolean;
  isPhoneLocked?: boolean;
  /** Anything step 1 needs beyond the shared fields (the office's company / shop line). */
  personalExtra?: ReactNode;
  /** Step 3: work areas and skills, or a digital partner's profile. */
  areasStep: ReactNode;
  onBack: () => void;
  onNext: () => void;
  /** The partner's own form keeps what is typed on the server between steps; the office's does not. */
  onSave?: () => void;
  isSaving?: boolean;
  isMovingOn?: boolean;
  /** What the last step's button says (Submit, Terms and verify...). */
  nextLabel: string;
}) {
  const t = useT();
  const missing = missingByStep[draft.step] ?? [];
  // A step can be reopened from the bar once every step before it is complete.
  const canOpenStep = (index: number) => missingByStep.slice(0, index).every((items) => items.length === 0);
  const outlined = 'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint';

  return (
    <>
      <StepBar steps={steps} current={draft.step} isDone={(index) => missingByStep[index].length === 0 && index < draft.step} canOpen={canOpenStep} onOpen={(step) => setDraft({ step })} />

      <h3 className="mt-[24px] text-[15px] font-semibold text-ink">
        {t('Step')} {STEP_NUMBERS[draft.step]}: {t(steps[draft.step])}
      </h3>

      {draft.step === 0 && (
        <>
          <PersonalStep draft={draft} setDraft={setDraft} editablePhone={editablePhone} isPhoneLocked={isPhoneLocked} />
          {personalExtra}
        </>
      )}
      {draft.step === 1 && upload && <DocumentsStep draft={draft} setDraft={setDraft} upload={upload} isMine={isMine} accountPhoto={accountPhoto ?? null} />}
      {draft.step === 1 && !upload && <p className="mt-[12px] text-[13px] font-medium text-muted">{t('Finish step 1 first: the pictures are uploaded onto the account.')}</p>}
      {draft.step === 2 && areasStep}
      {draft.step === 3 && <ContactsStep draft={draft} setDraft={setDraft} />}

      <div className="mt-[28px] flex items-center gap-[10px]">
        {draft.step > 0 && (
          <button type="button" onClick={onBack} className={`${onSave ? 'w-[104px] shrink-0' : 'flex-1'} ${outlined}`}>
            {t('Back')}
          </button>
        )}
        {onSave && (
          <button type="button" disabled={isSaving} onClick={onSave} className={`w-[104px] shrink-0 ${outlined}`}>
            {isSaving ? t('Saving...') : t('Save')}
          </button>
        )}
        {/* The one action that moves the form on, so it wears the brand gradient (CLAUDE.md). */}
        <button
          type="button"
          disabled={missing.length > 0 || isMovingOn}
          onClick={onNext}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isMovingOn ? t('Saving...') : nextLabel}
        </button>
      </div>
      {missing.length > 0 && (
        <p className="mt-[10px] text-center text-[12px] font-medium text-muted">
          {t('Still needed:')} {missing.map((item) => t(item)).join(', ')}
        </p>
      )}
    </>
  );
}
