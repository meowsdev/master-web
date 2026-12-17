'use client';

import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Briefcase01Icon, Call02Icon, Camera01Icon, Delete02Icon, File01Icon, Home01Icon, IdentityCardIcon, Link01Icon, Location01Icon, LockIcon, PlusSignIcon, UserIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { PartnerAreasSection } from '@/components/modals/profile/PartnerAreasSection';
import { PartnerSkillsSection } from '@/components/modals/profile/PartnerSkillsSection';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { usePartnerAreas } from '@/hooks/usePartnerAreas';
import { useServiceAreaLabel } from '@/hooks/useServiceAreaLabel';
import { EmergencyContact, KycGender, MyKyc, partnerKycService } from '@/services/partner-kyc.service';
import { serviceAssigneeService } from '@/services/service-assignee.service';
import type { ServiceKind } from '@/types/catalog.types';
import { KycImage } from './KycImage';
import { PartnerKindTabs } from './PartnerKindTabs';
import { PartnerTerms, partnerTermsService } from '@/services/partner-terms.service';
import { TermsText } from './TermsText';

import { LoadingState } from '@/components/ui/BrandLoader';
export const myKycQueryKey = (userId: string) => ['partner-kyc', userId];

const RELATIONS = ['Father', 'Mother', 'Brother', 'Sister', 'Wife', 'Husband', 'Son', 'Daughter', 'Relative', 'Friend'];
const GENDERS: Array<{ value: KycGender; label: string }> = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];
export const STEPS = ['Personal details', 'NID and photos', 'Service areas', 'Emergency contacts'] as const;
/**
 * A digital partner works online, so step 3 asks what they are good at instead of where they go
 * (docs/digital-service.md). Everything else is the same form.
 */
export const DIGITAL_STEPS = ['Personal details', 'NID and photos', 'Skills and profile', 'Emergency contacts'] as const;
export const stepsFor = (kind?: ServiceKind): readonly string[] => (kind === 'DIGITAL' ? DIGITAL_STEPS : STEPS);

const isBdMobile = (phone: string) => /^(?:\+?880|0)?1[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ''));
/** Digital partners: every work link is optional, added one at a time, up to this many (owner, 2026-12-12). */
export const MAX_LINKS = 6;
const isWebLink = (value: string | undefined) => /^https?:\/\/\S+$/i.test((value ?? '').trim());
/** The form always shows at least one empty box, so there is somewhere to type without pressing Add first. */
const toLinkSlots = (links: string[] = []) => (links.length > 0 ? links.slice(0, MAX_LINKS) : ['']);
const isNid = (nid: string) => /^(\d{10}|\d{13}|\d{17})$/.test(nid.replace(/\s/g, ''));
/** "+8801712345678" → "01712345678", the way people type it. */
export const localPhone = (phone: string | null) => (phone ? phone.replace(/^\+?880/, '0') : '');
const EMPTY_CONTACT: EmergencyContact = { name: '', relation: '', phone: '' };
export const STEP_NUMBERS = ['1', '2', '3', '4'];

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

export interface KycDraft {
  step: number;
  fullName: string;
  fatherName: string;
  motherName: string;
  contactPhone: string;
  gender: KycGender | '';
  districtId: number | null;
  upazilaId: number | null;
  postCode: string;
  addressDetail: string;
  nidNumber: string;
  tradeLicenseNo: string;
  nidFrontKey: string;
  nidBackKey: string;
  selfieKey: string;
  /** Digital partners only: what they are good at, how long, their work links and their CV. */
  bio: string;
  experienceYears: string;
  /** Work links, all optional; the person adds a box at a time (portfolio, LinkedIn, GitHub...). */
  links: string[];
  cvLink: string;
  cvFileKey: string;
  contacts: EmergencyContact[];
}

/** The form so far, from what was sent before (a rejected or pending one) or from the account. */
function startingDraft(info: MyKyc): KycDraft {
  const kyc = info.kyc;
  return {
    step: 0,
    fullName: kyc?.fullName ?? info.accountName ?? '',
    fatherName: kyc?.fatherName ?? '',
    motherName: kyc?.motherName ?? '',
    // Always the login number: shown, never edited (the server keeps it too).
    contactPhone: localPhone(info.accountPhone),
    gender: kyc?.gender ?? '',
    districtId: kyc?.districtId ?? null,
    upazilaId: kyc?.upazilaId ?? null,
    postCode: kyc?.postCode ?? '',
    addressDetail: kyc?.addressDetail ?? '',
    nidNumber: kyc?.nidNumber ?? '',
    tradeLicenseNo: kyc?.tradeLicenseNo ?? '',
    nidFrontKey: kyc?.nidFrontUrl ?? '',
    nidBackKey: kyc?.nidBackUrl ?? '',
    selfieKey: kyc?.selfieUrl ?? '',
    bio: info.bio ?? '',
    experienceYears: info.experienceYears ? String(info.experienceYears) : '',
    links: toLinkSlots(info.portfolioLinks),
    cvLink: info.cvLink ?? '',
    cvFileKey: info.cvFileKey ?? '',
    contacts: kyc?.emergencyContacts.length ? kyc.emergencyContacts.map((contact) => ({ ...contact, phone: localPhone(contact.phone) })) : [EMPTY_CONTACT, EMPTY_CONTACT],
  };
}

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
  const { data, isLoading, isError } = useQuery({ queryKey: myKycQueryKey(userId), queryFn: partnerKycService.getMine });

  return (
    <SidePanelShell title="Verification (KYC)" onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">The details could not be loaded, please try again in a little while.</p>}
      {data && (
        <div className="pb-[24px]">
          {data.kyc?.status === 'APPROVED' ? <ApprovedSummary info={data} /> : <KycWizard key={data.kyc?.submittedAt ?? 'new'} userId={userId} info={data} onSent={onClose} />}
        </div>
      )}
    </SidePanelShell>
  );
}

function ApprovedSummary({ info }: { info: MyKyc }) {
  const kyc = info.kyc!;
  return (
    <div className="mt-[16px] flex flex-col gap-[6px] text-[14px] font-medium text-ink">
      <p>Name: {kyc.fullName}</p>
      <p>NID: {kyc.nidNumber}</p>
      <p>Emergency contacts: {kyc.emergencyContacts.map((contact) => `${contact.name} (${contact.relation})`).join(', ')}</p>
      <p className="mt-[8px] text-[12px] text-muted">Contact support if you need to change these details.</p>
    </div>
  );
}

function KycWizard({ userId, info, onSent }: { userId: string; info: MyKyc; onSent: () => void }) {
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
    onError: (error) => toast.error(apiError(error, 'That could not be changed, please try again.')),
  });
  const isDigital = kind === 'DIGITAL';
  const steps = stepsFor(kind);
  const { data: areas } = usePartnerAreas(userId, { enabled: !isDigital });
  const hasServiceAreas = areas ? areas.length > 0 : info.hasServiceAreas;
  // A digital partner ticks the services they can do, in place of the areas they travel to.
  const { data: savedSkills } = useQuery({
    queryKey: ['partner-my-skills', userId],
    queryFn: serviceAssigneeService.getMySkills,
    enabled: isDigital,
  });
  const hasSkills = (savedSkills?.length ?? 0) > 0;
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
      toast.success('Your verification was submitted. An admin will check it and let you know.');
      onSent();
    },
    onError: (error) => {
      // The admin published new terms while the form was open: show those, to be read and accepted.
      if ((error as { response?: { status?: number } })?.response?.status === 409) {
        setHasAcceptedTerms(false);
        void termsQuery.refetch();
        toast.info('The terms have changed. Read the new ones and accept them again.');
        return;
      }
      toast.error(apiError(error, 'It could not be submitted.'));
    },
  });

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

      <h3 className="mt-[18px] text-[16px] font-semibold text-ink">
        Step {STEP_NUMBERS[draft.step]}: {steps[draft.step]}
      </h3>
      {draft.step === 0 && <PersonalStep draft={draft} setDraft={setDraft} />}
      {draft.step === 1 && <DocumentsStep draft={draft} setDraft={setDraft} />}
      {draft.step === 2 && (
        <>
          {/* Home & Field or Digital: everything before this step is the same for both (owner, 2026-12-17). */}
          <PartnerKindTabs kind={kind} isChanging={changeKind.isPending} onChange={(next) => changeKind.mutate(next)} />
          {isDigital ? (
            <DigitalSkillsStep userId={userId} draft={draft} setDraft={setDraft} />
          ) : (
            <>
              <p className="mt-[4px] text-[12px] font-medium text-muted">Choose the upazilas you can travel to and work in. Only orders from those areas come to you.</p>
              <div className="mt-[8px]">
                <PartnerAreasSection userId={userId} />
              </div>
              {/* And what they can do, Home & Field categories only (owner, 2026-12-12). It saves on its own
                  button, like the areas above it. */}
              <PartnerSkillsSection userId={userId} kind="HOME" />
            </>
          )}
        </>
      )}
      {draft.step === 3 && <ContactsStep draft={draft} setDraft={setDraft} />}

      <div className="mt-[28px] flex items-center gap-[10px]">
        {draft.step > 0 && (
          <button type="button" onClick={() => setDraft({ step: draft.step - 1 })} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
            Back
          </button>
        )}
        <button
          type="button"
          disabled={missing.length > 0}
          onClick={() => {
            if (!isLast) return setDraft({ step: draft.step + 1 });
            // Not sent yet: the terms come first, read and accepted every time.
            setHasAcceptedTerms(false);
            setIsReadingTerms(true);
          }}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isLast ? (info.kyc ? 'Submit again' : 'Submit') : 'Next'}
        </button>
      </div>
      {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">Still needed: {missing.join(', ')}</p>}
    </>
  );
}

/* The partner terms: text only, then the acceptance box and Submit & Confirm at the end of it. */
export function PartnerTermsView({
  terms,
  isLoadingTerms,
  hasAccepted,
  onAcceptedChange,
  isSending,
  onBack,
  onConfirm,
  intro = 'Read the terms below carefully before you submit.',
  acceptLabel = 'I have read, understood and accept all the terms above. The work I do and the way I behave are entirely my own responsibility.',
  confirmLabel = 'Submit & Confirm',
}: {
  terms: PartnerTerms | null;
  isLoadingTerms: boolean;
  hasAccepted: boolean;
  onAcceptedChange: (value: boolean) => void;
  isSending: boolean;
  onBack: () => void;
  onConfirm: () => void;
  /** The office fills this form in for a partner: the same page, its wording addressed to them. */
  intro?: string;
  acceptLabel?: string;
  confirmLabel?: string;
}) {
  return (
    <div className="mt-[16px]">
      <p className="mb-[10px] text-[12px] font-medium text-muted">{intro}</p>
      {isLoadingTerms && <p className="text-[14px] font-medium text-muted">Loading the terms...</p>}
      {/* The terms are the office's own text and come only from the database: before they are published there is
          nothing to accept, and nothing can be sent (owner, 2026-12-17). */}
      {!isLoadingTerms && !terms && (
        <p className="text-[14px] font-medium text-[#d64545]">The partner terms have not been published yet, so this cannot be sent. Please try again once the office has published them.</p>
      )}
      {terms && <TermsText terms={terms} />}

      <label className="mt-[16px] flex cursor-pointer items-start gap-[10px] rounded-[12px] bg-surface p-[12px]">
        <input type="checkbox" checked={hasAccepted} onChange={(event) => onAcceptedChange(event.target.checked)} className="mt-[2px] size-[18px] shrink-0 cursor-pointer accent-primary" />
        <span className="text-[13px] font-semibold leading-relaxed text-ink">{acceptLabel}</span>
      </label>

      <div className="mt-[20px] flex items-center gap-[10px]">
        <button type="button" disabled={isSending} onClick={onBack} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50">
          Back
        </button>
        <button
          type="button"
          disabled={!hasAccepted || isSending || !terms}
          onClick={onConfirm}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isSending ? 'Submitting...' : confirmLabel}
        </button>
      </div>
      {!hasAccepted && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">Tick the box accepting the terms before you submit.</p>}
    </div>
  );
}

/* 1 ─ 2 ─ 3 ─ 4: done steps show a tick and can be reopened; later steps stay shut until the ones before are complete. */
export function StepBar({
  current,
  isDone,
  canOpen,
  onOpen,
  steps = STEPS,
}: {
  current: number;
  isDone: (index: number) => boolean;
  canOpen: (index: number) => boolean;
  onOpen: (index: number) => void;
  /** The four labels to draw; a digital partner's third step is a different one (docs/digital-service.md). */
  steps?: readonly string[];
}) {
  return (
    <ol className="mt-[16px] flex items-start">
      {steps.map((label, index) => {
        const isCurrent = index === current;
        const done = isDone(index);
        const isOpenable = !isCurrent && canOpen(index);
        return (
          <li key={label} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span className={`h-[2px] flex-1 ${index === 0 ? 'opacity-0' : index <= current ? 'bg-primary' : 'bg-line'}`} />
              <button
                type="button"
                disabled={!isOpenable}
                onClick={() => onOpen(index)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Step ${STEP_NUMBERS[index]}: ${label}`}
                className={`flex size-[30px] shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors ${
                  isCurrent ? 'bg-primary text-white ring-4 ring-secondary' : done ? 'bg-secondary text-ink' : 'border border-chip bg-white text-muted'
                } ${isOpenable ? 'cursor-pointer' : 'cursor-default'}`}
              >
                {done ? '✓' : STEP_NUMBERS[index]}
              </button>
              <span className={`h-[2px] flex-1 ${index === steps.length - 1 ? 'opacity-0' : index < current ? 'bg-primary' : 'bg-line'}`} />
            </div>
            <span className={`mt-[6px] text-center text-[11px] font-semibold leading-[14px] ${isCurrent ? 'text-ink' : 'text-muted'}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * What each of the four parts still needs, in the words the form uses: personal details, NID and pictures, work
 * areas, family numbers. Shared by the partner's wizard and the admin's fill-in form, so both check the same.
 */
export function kycMissingByStep(draft: KycDraft, hasServiceAreas: boolean, kind: ServiceKind = 'HOME', hasSkills = false): string[][] {
  // A digital partner is asked what they are good at instead of where they work (docs/digital-service.md).
  const thirdStep =
    kind === 'DIGITAL'
      ? [
          // Saved with the picker's own button, like a Home & Field partner's areas.
          !hasSkills && 'at least one skill (tap Save services)',
          draft.bio.trim().length < 20 && 'about yourself (at least 20 characters)',
          !/^\d{1,2}$/.test(draft.experienceYears.trim()) && 'years of experience',
          // Every link is optional; only what was typed has to be a real link.
          draft.links.some((link) => link.trim() && !isWebLink(link)) && 'the links have to start with http:// or https://',
          !draft.cvLink.trim() && !draft.cvFileKey && 'a CV link or a CV file',
          draft.cvLink.trim() && !isWebLink(draft.cvLink) && 'a valid CV link',
        ]
      : [!hasServiceAreas && 'at least one service area'];
  return [
    [
      draft.fullName.trim().length < 2 && 'name',
      draft.fatherName.trim().length < 2 && "father's name",
      draft.motherName.trim().length < 2 && "mother's name",
      !draft.gender && 'gender',
      (!draft.districtId || !draft.upazilaId) && 'district and upazila',
      !/^\d{4}$/.test(draft.postCode) && 'post code',
      draft.addressDetail.trim().length < 3 && 'full address',
    ],
    [!isNid(draft.nidNumber) && 'NID number', !draft.nidFrontKey && 'photo of the NID front', !draft.nidBackKey && 'photo of the NID back', !draft.selfieKey && 'your own photo'],
    thirdStep,
    [draft.contacts.some((contact) => contact.name.trim().length < 2 || !contact.relation || !isBdMobile(contact.phone)) && 'emergency contacts'],
  ].map((items) => items.filter((item): item is string => Boolean(item)));
}

/** An empty form for someone with this login number (an admin filling in a new partner's KYC). */
export const emptyKycDraft = (loginNumber: string | null): KycDraft => ({
  step: 0,
  fullName: '',
  fatherName: '',
  motherName: '',
  contactPhone: localPhone(loginNumber),
  gender: '',
  districtId: null,
  upazilaId: null,
  postCode: '',
  addressDetail: '',
  nidNumber: '',
  tradeLicenseNo: '',
  nidFrontKey: '',
  nidBackKey: '',
  selfieKey: '',
  bio: '',
  experienceYears: '',
  links: toLinkSlots(),
  cvLink: '',
  cvFileKey: '',
  contacts: [EMPTY_CONTACT, EMPTY_CONTACT],
});

export type StepProps = {
  draft: KycDraft;
  setDraft: (change: Partial<KycDraft>) => void;
  /**
   * The office filling this in for someone who has no account yet (Add partner): the number is typed here and
   * becomes the account's login number. The partner's own form never lets it be changed.
   */
  editablePhone?: boolean;
  /** Set once the account exists: the number is kept on screen but no longer editable. */
  isPhoneLocked?: boolean;
};
/** Where a KYC picture is uploaded: the partner's own, or an admin's on their behalf. */
export type KycUpload = (file: File) => Promise<{ key: string }>;

/* Step 3, digital partners only: what they are good at and the proof of it, in place of the areas they travel to. */
export function DigitalSkillsStep({ userId, draft, setDraft }: { userId: string; draft: KycDraft; setDraft: (change: Partial<KycDraft>) => void }) {
  const [isUploadingCv, setIsUploadingCv] = useState(false);

  const pickCv = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('The file cannot be more than 5MB');
      return;
    }
    setIsUploadingCv(true);
    try {
      const { key } = await partnerKycService.uploadCv(file);
      setDraft({ cvFileKey: key });
    } catch (error) {
      toast.error(apiError(error, 'The CV was not uploaded, please try again'));
    } finally {
      setIsUploadingCv(false);
    }
  };

  const setLink = (index: number, value: string) =>
    setDraft({ links: draft.links.map((link, slot) => (slot === index ? value : link)) });
  const addLink = () => setDraft({ links: [...draft.links, ''] });
  // The last box is never taken away, so there is always somewhere to type.
  const removeLink = (index: number) => setDraft({ links: draft.links.filter((_, slot) => slot !== index) });

  return (
    <>
      <p className="mt-[4px] text-[12px] font-medium text-muted">
        You deliver your work online, so no service area is needed. Give your work, your experience, links to your work and your CV; an admin checks them.
      </p>

      <label className="mt-[14px] block">
        <span className="text-[13px] font-semibold text-ink">About yourself</span>
        <textarea
          value={draft.bio}
          onChange={(event) => setDraft({ bio: event.target.value })}
          rows={4}
          maxLength={600}
          placeholder="What kind of work you do, which tools or skills you are good at, what you have done before"
          className="mt-[6px] w-full rounded-[10px] border border-line bg-white p-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary"
        />
      </label>
      {/* The same picker as Edit Profile, showing digital categories only (owner, 2026-12-12). It saves on its
          own button, like the work areas of a Home & Field partner. */}
      <div className="mt-[4px]">
        <PartnerSkillsSection userId={userId} kind="DIGITAL" />
      </div>

      <OrderField icon={Briefcase01Icon}>
        <input
          value={draft.experienceYears}
          onChange={(event) => setDraft({ experienceYears: event.target.value.replace(/\D/g, '').slice(0, 2) })}
          inputMode="numeric"
          aria-label="Years of experience"
          placeholder="How many years of experience"
          className={fieldControlClass}
        />
      </OrderField>

      {/* Every link is optional: a box at a time, added with the button (owner, 2026-12-12). */}
      <p className="mt-[20px] text-[13px] font-semibold text-ink">Links to your work (optional)</p>
      <p className="mt-[2px] text-[12px] font-medium text-muted">Portfolio, LinkedIn, Behance, GitHub — give whatever you have. A link has to start with https://.</p>
      {draft.links.map((link, index) => (
        <div key={`link-${index}`} className="flex items-center gap-[8px]">
          <div className="min-w-0 flex-1">
            <OrderField icon={Link01Icon}>
              <input
                value={link}
                onChange={(event) => setLink(index, event.target.value)}
                maxLength={300}
                inputMode="url"
                aria-label={`Link ${index + 1}`}
                placeholder="https://..."
                className={fieldControlClass}
              />
            </OrderField>
          </div>
          {draft.links.length > 1 && (
            <button
              type="button"
              onClick={() => removeLink(index)}
              aria-label={`Remove link ${index + 1}`}
              className="mt-[10px] shrink-0 cursor-pointer rounded-full p-[6px] text-[#d64545] hover:bg-[#fdecec]"
            >
              <HugeiconsIcon icon={Delete02Icon} size={16} />
            </button>
          )}
        </div>
      ))}
      {draft.links.length < MAX_LINKS && (
        <button
          type="button"
          onClick={addLink}
          className="mt-[10px] flex h-[40px] w-fit cursor-pointer items-center gap-[6px] rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={16} />
          Add a link
        </button>
      )}

      <p className="mt-[20px] text-[13px] font-semibold text-ink">CV</p>
      <p className="mt-[2px] text-[12px] font-medium text-muted">Give a link to your CV, or upload a file (PDF or image, at most 5MB). Either one is enough.</p>
      <OrderField icon={Link01Icon}>
        <input
          value={draft.cvLink}
          onChange={(event) => setDraft({ cvLink: event.target.value })}
          maxLength={300}
          inputMode="url"
          aria-label="CV link"
          placeholder="CV link (Google Drive, Dropbox and so on)"
          className={fieldControlClass}
        />
      </OrderField>
      <label className="mt-[10px] flex h-[44px] w-full cursor-pointer items-center gap-[8px] rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink hover:bg-surface">
        <HugeiconsIcon icon={File01Icon} size={18} className="shrink-0" />
        <span className="min-w-0 truncate">
          {isUploadingCv ? 'Uploading...' : draft.cvFileKey ? 'CV file uploaded — tap to change it' : 'Upload a CV file'}
        </span>
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void pickCv(file);
          }}
        />
      </label>
      {draft.cvFileKey && (
        <button type="button" onClick={() => setDraft({ cvFileKey: '' })} className="mt-[6px] cursor-pointer text-[12px] font-semibold text-[#d64545] hover:underline">
          Remove the uploaded CV
        </button>
      )}

      <p className="mt-[16px] text-[12px] font-medium text-muted">Once you are approved, choose which services you take from “Services I offer” on your profile.</p>
    </>
  );
}

/* Step 1: who they are, and the address written on their NID. */
export function PersonalStep({ draft, setDraft, editablePhone = false, isPhoneLocked = false }: StepProps) {
  const { districts, upazilas } = useLocationOptions(draft.districtId);
  return (
    <>
      <OrderField icon={UserIcon}>
        <input value={draft.fullName} onChange={(event) => setDraft({ fullName: event.target.value })} maxLength={100} placeholder="Your name (as on the NID)" className={fieldControlClass} />
      </OrderField>
      <OrderField icon={UserIcon}>
        <input value={draft.fatherName} onChange={(event) => setDraft({ fatherName: event.target.value })} maxLength={100} placeholder="Father's name" className={fieldControlClass} />
      </OrderField>
      <OrderField icon={UserIcon}>
        <input value={draft.motherName} onChange={(event) => setDraft({ motherName: event.target.value })} maxLength={100} placeholder="Mother's name" className={fieldControlClass} />
      </OrderField>
      {editablePhone ? (
        <>
          {/* Add partner: the office types the number that becomes the account (owner, 2026-12-10). +88 is fixed
              and 11 digits are typed with the leading 0, as everywhere else in the app. */}
          <OrderField icon={Call02Icon}>
            <span className="shrink-0 text-[14px] font-semibold text-muted">+88</span>
            <input
              value={draft.contactPhone}
              onChange={(event) => setDraft({ contactPhone: event.target.value.replace(/\D/g, '').slice(0, 11) })}
              readOnly={isPhoneLocked}
              inputMode="numeric"
              aria-label="Phone number"
              placeholder="01XXXXXXXXX"
              className={`${fieldControlClass} ${isPhoneLocked ? 'cursor-not-allowed text-muted' : ''}`}
            />
            {isPhoneLocked && <HugeiconsIcon icon={LockIcon} size={16} className="shrink-0 text-muted" />}
          </OrderField>
          <p className="mt-[4px] text-[12px] font-medium text-muted">
            {isPhoneLocked ? 'The account was created with this number, so it can no longer be changed.' : 'The partner logs in with an OTP on this number.'}
          </p>
        </>
      ) : (
        <>
          <OrderField icon={Call02Icon}>
            {/* The login number: it identifies the account (and every role on it), so it cannot be changed here. */}
            <input value={draft.contactPhone} readOnly aria-readonly="true" aria-label="Phone number" className={`${fieldControlClass} cursor-not-allowed text-muted`} />
            <HugeiconsIcon icon={LockIcon} size={16} className="shrink-0 text-muted" />
          </OrderField>
          <p className="mt-[4px] text-[12px] font-medium text-muted">The login number; it cannot be changed.</p>
        </>
      )}

      <p className="mt-[20px] text-[13px] font-semibold text-ink">Gender</p>
      <div className="mt-[8px] flex gap-[8px]" role="radiogroup" aria-label="Gender">
        {GENDERS.map((gender) => (
          <button
            key={gender.value}
            type="button"
            role="radio"
            aria-checked={draft.gender === gender.value}
            onClick={() => setDraft({ gender: gender.value })}
            className={`h-[36px] flex-1 cursor-pointer rounded-[20px] border text-[14px] font-semibold transition-colors ${draft.gender === gender.value ? 'border-secondary bg-secondary text-ink' : 'border-chip text-muted hover:text-ink'}`}
          >
            {gender.label}
          </button>
        ))}
      </div>

      <p className="mt-[20px] text-[13px] font-semibold text-ink">Address (as on the NID)</p>
      <OrderSelect
        icon={Location01Icon}
        placeholder="District"
        value={draft.districtId ? String(draft.districtId) : ''}
        options={districts.map((item) => ({ value: String(item.id), label: item.name }))}
        onChange={(value) => setDraft({ districtId: value ? Number(value) : null, upazilaId: null })}
      />
      <OrderSelect
        icon={Location01Icon}
        placeholder="Upazila"
        value={draft.upazilaId ? String(draft.upazilaId) : ''}
        disabled={!draft.districtId}
        options={upazilas.map((item) => ({ value: String(item.id), label: item.name }))}
        onChange={(value) => setDraft({ upazilaId: value ? Number(value) : null })}
      />
      <OrderField icon={Location01Icon}>
        <input value={draft.postCode} onChange={(event) => setDraft({ postCode: event.target.value.replace(/\D/g, '').slice(0, 4) })} inputMode="numeric" placeholder="Post code (4 digits)" className={fieldControlClass} />
      </OrderField>
      <OrderField icon={Home01Icon}>
        <input value={draft.addressDetail} onChange={(event) => setDraft({ addressDetail: event.target.value })} maxLength={300} placeholder="Village / road / house number" className={fieldControlClass} />
      </OrderField>
    </>
  );
}

/* Step 2: the NID number, both sides of the card and a photo of the partner. */
export function DocumentsStep({ draft, setDraft, upload = partnerKycService.uploadDocument }: StepProps & { upload?: KycUpload }) {
  return (
    <>
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.nidNumber} onChange={(event) => setDraft({ nidNumber: event.target.value.replace(/[^\d\s]/g, '') })} inputMode="numeric" maxLength={20} placeholder="NID number (10, 13 or 17 digits)" className={fieldControlClass} />
      </OrderField>
      {draft.nidNumber.trim() !== '' && !isNid(draft.nidNumber) && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">An NID number has 10, 13 or 17 digits.</p>}
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.tradeLicenseNo} onChange={(event) => setDraft({ tradeLicenseNo: event.target.value })} maxLength={40} placeholder="Trade licence number (if you have one)" className={fieldControlClass} />
      </OrderField>
      <div className="mt-[18px] grid grid-cols-3 gap-[8px]">
        <DocumentUpload label="NID front" fileKey={draft.nidFrontKey} upload={upload} onUploaded={(nidFrontKey) => setDraft({ nidFrontKey })} />
        <DocumentUpload label="NID back" fileKey={draft.nidBackKey} upload={upload} onUploaded={(nidBackKey) => setDraft({ nidBackKey })} />
        <DocumentUpload label="Your photo" fileKey={draft.selfieKey} upload={upload} onUploaded={(selfieKey) => setDraft({ selfieKey })} isPhoto />
      </div>
      <p className="mt-[8px] text-[12px] font-medium text-muted">The photos have to be clear enough to read. Only you and an admin can see them.</p>
    </>
  );
}

/* Step 4: two or three family numbers, then a last look at everything before it is sent. */
export function ContactsStep({ draft, setDraft }: StepProps) {
  const setContact = (index: number, change: Partial<EmergencyContact>) =>
    setDraft({ contacts: draft.contacts.map((contact, i) => (i === index ? { ...contact, ...change } : contact)) });
  const homeArea = useServiceAreaLabel(draft.districtId, draft.upazilaId);
  const gender = GENDERS.find((item) => item.value === draft.gender)?.label;

  return (
    <>
      <p className="mt-[4px] text-[12px] font-medium text-muted">If you cannot be reached on your own number, these family numbers are called. Do not give your own number. ({draft.contacts.length}/3)</p>
      {draft.contacts.map((contact, index) => (
        <div key={index} className="mt-[10px] rounded-[12px] border border-line bg-white px-[12px] pb-[12px]">
          <div className="flex items-center justify-between pt-[10px]">
            <span className="text-[13px] font-semibold text-ink">Contact {STEP_NUMBERS[index]}</span>
            {draft.contacts.length > 2 && (
              <button type="button" onClick={() => setDraft({ contacts: draft.contacts.filter((_, i) => i !== index) })} aria-label="Delete" className="cursor-pointer text-muted hover:text-[#d64545]">
                <HugeiconsIcon icon={Delete02Icon} size={18} />
              </button>
            )}
          </div>
          <OrderField icon={UserIcon}>
            <input value={contact.name} onChange={(event) => setContact(index, { name: event.target.value })} maxLength={60} placeholder="Name" className={fieldControlClass} />
          </OrderField>
          <OrderSelect icon={UserIcon} placeholder="Relation" value={contact.relation} options={RELATIONS.map((relation) => ({ value: relation, label: relation }))} onChange={(value) => setContact(index, { relation: value })} />
          <OrderField icon={Call02Icon}>
            <input value={contact.phone} onChange={(event) => setContact(index, { phone: event.target.value })} inputMode="tel" maxLength={16} placeholder="Mobile number (01XXXXXXXXX)" className={fieldControlClass} />
          </OrderField>
          {contact.phone.trim() !== '' && !isBdMobile(contact.phone) && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">Write a valid mobile number.</p>}
        </div>
      ))}
      {draft.contacts.length < 3 && (
        <button type="button" onClick={() => setDraft({ contacts: [...draft.contacts, EMPTY_CONTACT] })} className="mt-[10px] flex cursor-pointer items-center gap-[6px] text-[14px] font-semibold text-primary">
          <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2.5} />
          Add another number
        </button>
      )}

      {/* A last look before sending. */}
      <div className="mt-[20px] rounded-[12px] bg-surface p-[12px] text-[13px] font-medium text-ink">
        <p className="mb-[6px] text-[13px] font-semibold">Check these before you submit</p>
        <p>{draft.fullName} · {gender}</p>
        <p className="text-muted">Father: {draft.fatherName} · Mother: {draft.motherName}</p>
        <p className="text-muted">Phone: {draft.contactPhone} · NID: {draft.nidNumber}</p>
        <p className="text-muted">Address: {[draft.addressDetail, homeArea, draft.postCode].filter(Boolean).join(', ')}</p>
      </div>
    </>
  );
}

/* One private picture: tap to choose, it uploads at once and shows from the server. */
function DocumentUpload({ label, fileKey, onUploaded, isPhoto = false, upload: uploadFile }: { label: string; fileKey: string; onUploaded: (key: string) => void; isPhoto?: boolean; upload: KycUpload }) {
  const upload = useMutation({
    mutationFn: uploadFile,
    onSuccess: (result) => onUploaded(result.key),
    onError: (error) => toast.error(apiError(error, 'The photo was not uploaded.')),
  });

  return (
    <label className="flex cursor-pointer flex-col items-center gap-[6px]">
      <span className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[10px] border ${fileKey ? 'border-primary' : 'border-dashed border-chip'} bg-surface`}>
        {fileKey ? <KycImage key={fileKey} fileKey={fileKey} alt={label} className="size-full" /> : <HugeiconsIcon icon={isPhoto ? Camera01Icon : IdentityCardIcon} size={26} className="text-muted" />}
        {upload.isPending && <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-[12px] font-semibold text-ink">Uploading...</span>}
      </span>
      <span className="text-center text-[12px] font-semibold text-ink">{fileKey ? `${label} ✓` : label}</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture={isPhoto ? 'user' : undefined}
        className="hidden"
        disabled={upload.isPending}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          // Shrunk before upload (lib/image-compress), so a camera photo of up to 20MB is fine.
          if (file.size > 20 * 1024 * 1024) {
            toast.error('The photo has to be under 20MB.');
            return;
          }
          upload.mutate(file);
        }}
      />
    </label>
  );
}
