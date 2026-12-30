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
 * There is one way into it: PartnerApplyForm, which every screen uses -- the partner's own, the office adding a
 * partner, the office completing one (owner, 2026-12-30). It takes no per-caller fields on purpose: a prop that
 * added or hid a field here is exactly how the three screens drifted apart before.
 */
export function KycStepsForm({
  draft,
  setDraft,
  steps,
  missingByStep,
  upload,
  isMine = false,
  accountPhoto,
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

      {draft.step === 0 && <PersonalStep draft={draft} setDraft={setDraft} />}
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
