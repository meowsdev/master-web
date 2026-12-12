'use client';

import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Briefcase01Icon, Call02Icon, Camera01Icon, Delete02Icon, File01Icon, Home01Icon, IdentityCardIcon, Link01Icon, Location01Icon, LockIcon, PlusSignIcon, UserIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { ProviderAreasSection } from '@/components/modals/profile/ProviderAreasSection';
import { ProviderSkillsSection } from '@/components/modals/profile/ProviderSkillsSection';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { useProviderAreas } from '@/hooks/useProviderAreas';
import { useServiceAreaLabel } from '@/hooks/useServiceAreaLabel';
import { EmergencyContact, KycGender, MyKyc, providerKycService } from '@/services/provider-kyc.service';
import { serviceAssigneeService } from '@/services/service-assignee.service';
import type { ServiceKind } from '@/types/catalog.types';
import { KycImage } from './KycImage';
import { KycStatusCard } from './KycStatusCard';
import { ProviderTerms, providerTermsService } from '@/services/provider-terms.service';
import { TermsText } from './TermsText';

import { LoadingState } from '@/components/ui/BrandLoader';
export const myKycQueryKey = (userId: string) => ['provider-kyc', userId];

const RELATIONS = ['বাবা', 'মা', 'ভাই', 'বোন', 'স্ত্রী', 'স্বামী', 'ছেলে', 'মেয়ে', 'আত্মীয়', 'বন্ধু'];
const GENDERS: Array<{ value: KycGender; label: string }> = [
  { value: 'MALE', label: 'পুরুষ' },
  { value: 'FEMALE', label: 'মহিলা' },
  { value: 'OTHER', label: 'অন্যান্য' },
];
export const STEPS = ['ব্যক্তিগত তথ্য', 'NID ও ছবি', 'কাজের এলাকা', 'জরুরি যোগাযোগ'] as const;
/**
 * A digital provider works online, so step 3 asks what they are good at instead of where they go
 * (docs/digital-service.md). Everything else is the same form.
 */
export const DIGITAL_STEPS = ['ব্যক্তিগত তথ্য', 'NID ও ছবি', 'দক্ষতা ও পরিচিতি', 'জরুরি যোগাযোগ'] as const;
export const stepsFor = (kind?: ServiceKind): readonly string[] => (kind === 'DIGITAL' ? DIGITAL_STEPS : STEPS);

const isBdMobile = (phone: string) => /^(?:\+?880|0)?1[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ''));
/** Digital providers: every work link is optional, added one at a time, up to this many (owner, 2026-12-12). */
export const MAX_LINKS = 6;
const isWebLink = (value: string | undefined) => /^https?:\/\/\S+$/i.test((value ?? '').trim());
/** The form always shows at least one empty box, so there is somewhere to type without pressing Add first. */
const toLinkSlots = (links: string[] = []) => (links.length > 0 ? links.slice(0, MAX_LINKS) : ['']);
const isNid = (nid: string) => /^(\d{10}|\d{13}|\d{17})$/.test(nid.replace(/\s/g, ''));
/** "+8801712345678" → "01712345678", the way people type it. */
export const localPhone = (phone: string | null) => (phone ? phone.replace(/^\+?880/, '0') : '');
const EMPTY_CONTACT: EmergencyContact = { name: '', relation: '', phone: '' };
export const BN_DIGITS = ['১', '২', '৩', '৪'];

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
  /** Digital providers only: what they are good at, how long, their work links and their CV. */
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
 * The provider's verification, on the right after login, in four steps that open one after another:
 * 1 personal details and the NID address, 2 NID number and pictures, 3 the areas they work in, 4 family numbers to
 * call when they cannot be reached, with a last look before sending. Sent for admin review; a rejection comes back
 * with the reason, to fix and send again. Approved: read-only.
 */
export function ProviderKycPanel({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data, isLoading, isError } = useQuery({ queryKey: myKycQueryKey(userId), queryFn: providerKycService.getMine });

  return (
    <SidePanelShell title="ভেরিফিকেশন (KYC)" onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">তথ্য আনা যায়নি, একটু পরে আবার চেষ্টা করুন।</p>}
      {data && (
        <div className="pb-[24px]">
          <KycStatusCard info={data} />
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
      <p>নাম: {kyc.fullName}</p>
      <p>NID: {kyc.nidNumber}</p>
      <p>জরুরি যোগাযোগ: {kyc.emergencyContacts.map((contact) => `${contact.name} (${contact.relation})`).join(', ')}</p>
      <p className="mt-[8px] text-[12px] text-muted">তথ্য বদলাতে হলে সাপোর্টে যোগাযোগ করুন।</p>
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
  // Which of the two kinds of provider this is: it decides step 3 and what has to be filled in there.
  const kind: ServiceKind = info.kind ?? 'HOME';
  const isDigital = kind === 'DIGITAL';
  const steps = stepsFor(kind);
  const { data: areas } = useProviderAreas(userId, { enabled: !isDigital });
  const hasServiceAreas = areas ? areas.length > 0 : info.hasServiceAreas;
  // A digital provider ticks the services they can do, in place of the areas they travel to.
  const { data: savedSkills } = useQuery({
    queryKey: ['provider-my-skills', userId],
    queryFn: serviceAssigneeService.getMySkills,
    enabled: isDigital,
  });
  const hasSkills = (savedSkills?.length ?? 0) > 0;
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  // The terms in force, fetched when they are about to be read (an admin may have changed them).
  const termsQuery = useQuery({ queryKey: ['provider-terms-current'], queryFn: providerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  // What each step still needs; a step's Next opens only once its list is empty.
  const missingByStep = kycMissingByStep(draft, hasServiceAreas, kind, hasSkills);
  const missing = missingByStep[draft.step];
  const isLast = draft.step === steps.length - 1;
  // A step can be reopened from the bar once every step before it is complete.
  const canOpenStep = (index: number) => missingByStep.slice(0, index).every((items) => items.length === 0);

  const submit = useMutation({
    mutationFn: () =>
      providerKycService.submit({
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
        // A digital provider's profile is filled from these instead of work areas.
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
      toast.success('ভেরিফিকেশন জমা হয়েছে। এডমিন যাচাই করে জানাবে।');
      onSent();
    },
    onError: (error) => {
      // The admin published new terms while the form was open: show those, to be read and accepted.
      if ((error as { response?: { status?: number } })?.response?.status === 409) {
        setHasAcceptedTerms(false);
        void termsQuery.refetch();
        toast.info('শর্তাবলি বদলেছে। নতুনগুলো পড়ে আবার মেনে নিন।');
        return;
      }
      toast.error(apiError(error, 'জমা দেওয়া যায়নি।'));
    },
  });

  /*
   * After step 4: the provider terms, not a numbered step. Only the text, read through, then "I have read and
   * accept" and Submit & Confirm, which is what actually sends the verification.
   */
  if (isReadingTerms) {
    return (
      <ProviderTermsView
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
        ধাপ {BN_DIGITS[draft.step]}: {steps[draft.step]}
      </h3>
      {draft.step === 0 && <PersonalStep draft={draft} setDraft={setDraft} />}
      {draft.step === 1 && <DocumentsStep draft={draft} setDraft={setDraft} />}
      {draft.step === 2 &&
        (isDigital ? (
          <DigitalSkillsStep userId={userId} draft={draft} setDraft={setDraft} />
        ) : (
          <>
            <p className="mt-[4px] text-[12px] font-medium text-muted">যেসব উপজেলায় গিয়ে কাজ করতে পারবেন সেগুলো বেছে নিন। এই এলাকার অর্ডারই আপনার কাছে আসবে।</p>
            <div className="mt-[8px]">
              <ProviderAreasSection userId={userId} />
            </div>
            {/* And what they can do, Home & Field categories only (owner, 2026-12-12). It saves on its own
                button, like the areas above it. */}
            <ProviderSkillsSection userId={userId} kind="HOME" />
          </>
        ))}
      {draft.step === 3 && <ContactsStep draft={draft} setDraft={setDraft} />}

      <div className="mt-[28px] flex items-center gap-[10px]">
        {draft.step > 0 && (
          <button type="button" onClick={() => setDraft({ step: draft.step - 1 })} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
            পেছনে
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
          {isLast ? (info.kyc ? 'আবার জমা দিন' : 'জমা দিন') : 'পরবর্তী'}
        </button>
      </div>
      {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">বাকি আছে: {missing.join(', ')}</p>}
    </>
  );
}

/* The provider terms: text only, then the acceptance box and Submit & Confirm at the end of it. */
export function ProviderTermsView({
  terms,
  isLoadingTerms,
  hasAccepted,
  onAcceptedChange,
  isSending,
  onBack,
  onConfirm,
  intro = 'জমা দেওয়ার আগে নিচের শর্তগুলো মন দিয়ে পড়ুন।',
  acceptLabel = 'আমি উপরের সব শর্ত পড়েছি, বুঝেছি এবং মেনে নিচ্ছি। আমার কাজ ও আচরণের সম্পূর্ণ দায়ভার আমার নিজের।',
  confirmLabel = 'Submit & Confirm',
}: {
  terms: ProviderTerms | null;
  isLoadingTerms: boolean;
  hasAccepted: boolean;
  onAcceptedChange: (value: boolean) => void;
  isSending: boolean;
  onBack: () => void;
  onConfirm: () => void;
  /** The office fills this form in for a provider: the same page, its wording addressed to them. */
  intro?: string;
  acceptLabel?: string;
  confirmLabel?: string;
}) {
  return (
    <div className="mt-[16px]">
      <p className="mb-[10px] text-[12px] font-medium text-muted">{intro}</p>
      {isLoadingTerms && <p className="text-[14px] font-medium text-muted">শর্তাবলি আনা হচ্ছে...</p>}
      {!isLoadingTerms && !terms && <p className="text-[14px] font-medium text-[#d64545]">শর্তাবলি আনা যায়নি। একটু পরে আবার চেষ্টা করুন।</p>}
      {terms && <TermsText terms={terms} />}

      <label className="mt-[16px] flex cursor-pointer items-start gap-[10px] rounded-[12px] bg-surface p-[12px]">
        <input type="checkbox" checked={hasAccepted} onChange={(event) => onAcceptedChange(event.target.checked)} className="mt-[2px] size-[18px] shrink-0 cursor-pointer accent-primary" />
        <span className="text-[13px] font-semibold leading-relaxed text-ink">{acceptLabel}</span>
      </label>

      <div className="mt-[20px] flex items-center gap-[10px]">
        <button type="button" disabled={isSending} onClick={onBack} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50">
          পেছনে
        </button>
        <button
          type="button"
          disabled={!hasAccepted || isSending || !terms}
          onClick={onConfirm}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isSending ? 'জমা হচ্ছে...' : confirmLabel}
        </button>
      </div>
      {!hasAccepted && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">জমা দিতে আগে শর্তগুলো মেনে নেওয়ার ঘরে টিক দিন।</p>}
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
  /** The four labels to draw; a digital provider's third step is a different one (docs/digital-service.md). */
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
                aria-label={`ধাপ ${BN_DIGITS[index]}: ${label}`}
                className={`flex size-[30px] shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors ${
                  isCurrent ? 'bg-primary text-white ring-4 ring-secondary' : done ? 'bg-secondary text-ink' : 'border border-chip bg-white text-muted'
                } ${isOpenable ? 'cursor-pointer' : 'cursor-default'}`}
              >
                {done ? '✓' : BN_DIGITS[index]}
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
 * areas, family numbers. Shared by the provider's wizard and the admin's fill-in form, so both check the same.
 */
export function kycMissingByStep(draft: KycDraft, hasServiceAreas: boolean, kind: ServiceKind = 'HOME', hasSkills = false): string[][] {
  // A digital provider is asked what they are good at instead of where they work (docs/digital-service.md).
  const thirdStep =
    kind === 'DIGITAL'
      ? [
          // Saved with the picker's own button, like a Home & Field provider's areas.
          !hasSkills && 'অন্তত একটি স্কিল (Save services চাপুন)',
          draft.bio.trim().length < 20 && 'নিজের সম্পর্কে (অন্তত ২০ অক্ষর)',
          !/^\d{1,2}$/.test(draft.experienceYears.trim()) && 'অভিজ্ঞতার বছর',
          // Every link is optional; only what was typed has to be a real link.
          draft.links.some((link) => link.trim() && !isWebLink(link)) && 'লিঙ্কগুলো http:// বা https:// দিয়ে শুরু হতে হবে',
          !draft.cvLink.trim() && !draft.cvFileKey && 'CV লিঙ্ক বা CV ফাইল',
          draft.cvLink.trim() && !isWebLink(draft.cvLink) && 'সঠিক CV লিঙ্ক',
        ]
      : [!hasServiceAreas && 'অন্তত একটি কাজের এলাকা'];
  return [
    [
      draft.fullName.trim().length < 2 && 'নাম',
      draft.fatherName.trim().length < 2 && 'বাবার নাম',
      draft.motherName.trim().length < 2 && 'মায়ের নাম',
      !draft.gender && 'লিঙ্গ',
      (!draft.districtId || !draft.upazilaId) && 'জেলা ও উপজেলা',
      !/^\d{4}$/.test(draft.postCode) && 'পোস্ট কোড',
      draft.addressDetail.trim().length < 3 && 'বিস্তারিত ঠিকানা',
    ],
    [!isNid(draft.nidNumber) && 'NID নম্বর', !draft.nidFrontKey && 'NID সামনের ছবি', !draft.nidBackKey && 'NID পেছনের ছবি', !draft.selfieKey && 'নিজের ছবি'],
    thirdStep,
    [draft.contacts.some((contact) => contact.name.trim().length < 2 || !contact.relation || !isBdMobile(contact.phone)) && 'জরুরি যোগাযোগ'],
  ].map((items) => items.filter((item): item is string => Boolean(item)));
}

/** An empty form for someone with this login number (an admin filling in a new provider's KYC). */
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
   * The office filling this in for someone who has no account yet (Add provider): the number is typed here and
   * becomes the account's login number. The provider's own form never lets it be changed.
   */
  editablePhone?: boolean;
  /** Set once the account exists: the number is kept on screen but no longer editable. */
  isPhoneLocked?: boolean;
};
/** Where a KYC picture is uploaded: the provider's own, or an admin's on their behalf. */
export type KycUpload = (file: File) => Promise<{ key: string }>;

/* Step 3, digital providers only: what they are good at and the proof of it, in place of the areas they travel to. */
export function DigitalSkillsStep({ userId, draft, setDraft }: { userId: string; draft: KycDraft; setDraft: (change: Partial<KycDraft>) => void }) {
  const [isUploadingCv, setIsUploadingCv] = useState(false);

  const pickCv = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('ফাইল 5MB-এর বেশি হতে পারবে না');
      return;
    }
    setIsUploadingCv(true);
    try {
      const { key } = await providerKycService.uploadCv(file);
      setDraft({ cvFileKey: key });
    } catch (error) {
      toast.error(apiError(error, 'CV আপলোড হয়নি, আবার চেষ্টা করুন'));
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
        আপনি অনলাইনে কাজ ডেলিভারি করবেন, তাই কোনো কাজের এলাকা লাগবে না। নিজের কাজ, অভিজ্ঞতা, কাজের লিঙ্ক আর CV দিন; এডমিন এগুলো দেখে যাচাই করবে।
      </p>

      <label className="mt-[14px] block">
        <span className="text-[13px] font-semibold text-ink">নিজের সম্পর্কে</span>
        <textarea
          value={draft.bio}
          onChange={(event) => setDraft({ bio: event.target.value })}
          rows={4}
          maxLength={600}
          placeholder="কী ধরনের কাজ করেন, কোন টুল বা স্কিলে দক্ষ, আগে কী কাজ করেছেন"
          className="mt-[6px] w-full rounded-[10px] border border-line bg-white p-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary"
        />
      </label>
      {/* The same picker as Edit Profile, showing digital categories only (owner, 2026-12-12). It saves on its
          own button, like the work areas of a Home & Field provider. */}
      <div className="mt-[4px]">
        <ProviderSkillsSection userId={userId} kind="DIGITAL" />
      </div>

      <OrderField icon={Briefcase01Icon}>
        <input
          value={draft.experienceYears}
          onChange={(event) => setDraft({ experienceYears: event.target.value.replace(/\D/g, '').slice(0, 2) })}
          inputMode="numeric"
          aria-label="অভিজ্ঞতার বছর"
          placeholder="অভিজ্ঞতা কত বছরের"
          className={fieldControlClass}
        />
      </OrderField>

      {/* Every link is optional: a box at a time, added with the button (owner, 2026-12-12). */}
      <p className="mt-[20px] text-[13px] font-semibold text-ink">কাজের লিঙ্ক (ঐচ্ছিক)</p>
      <p className="mt-[2px] text-[12px] font-medium text-muted">পোর্টফোলিও, LinkedIn, Behance, GitHub — যা আছে দিন। লিঙ্ক https:// দিয়ে শুরু হতে হবে।</p>
      {draft.links.map((link, index) => (
        <div key={`link-${index}`} className="flex items-center gap-[8px]">
          <div className="min-w-0 flex-1">
            <OrderField icon={Link01Icon}>
              <input
                value={link}
                onChange={(event) => setLink(index, event.target.value)}
                maxLength={300}
                inputMode="url"
                aria-label={`লিঙ্ক ${index + 1}`}
                placeholder="https://..."
                className={fieldControlClass}
              />
            </OrderField>
          </div>
          {draft.links.length > 1 && (
            <button
              type="button"
              onClick={() => removeLink(index)}
              aria-label={`লিঙ্ক ${index + 1} সরান`}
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
          লিঙ্ক যোগ করুন
        </button>
      )}

      <p className="mt-[20px] text-[13px] font-semibold text-ink">CV</p>
      <p className="mt-[2px] text-[12px] font-medium text-muted">CV-র লিঙ্ক দিন, অথবা ফাইল আপলোড করুন (PDF বা ছবি, সর্বোচ্চ 5MB)। যেকোনো একটি হলেই হবে।</p>
      <OrderField icon={Link01Icon}>
        <input
          value={draft.cvLink}
          onChange={(event) => setDraft({ cvLink: event.target.value })}
          maxLength={300}
          inputMode="url"
          aria-label="CV লিঙ্ক"
          placeholder="CV লিঙ্ক (Google Drive, Dropbox ইত্যাদি)"
          className={fieldControlClass}
        />
      </OrderField>
      <label className="mt-[10px] flex h-[44px] w-full cursor-pointer items-center gap-[8px] rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink hover:bg-surface">
        <HugeiconsIcon icon={File01Icon} size={18} className="shrink-0" />
        <span className="min-w-0 truncate">
          {isUploadingCv ? 'আপলোড হচ্ছে...' : draft.cvFileKey ? 'CV ফাইল আপলোড হয়েছে — বদলাতে চাপ দিন' : 'CV ফাইল আপলোড করুন'}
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
          আপলোড করা CV সরান
        </button>
      )}

      <p className="mt-[16px] text-[12px] font-medium text-muted">কোন কোন সার্ভিসের কাজ নেবেন সেটা অ্যাপ্রুভের পরে প্রোফাইলের “Services I offer” থেকে বেছে নেবেন।</p>
    </>
  );
}

/* Step 1: who they are, and the address written on their NID. */
export function PersonalStep({ draft, setDraft, editablePhone = false, isPhoneLocked = false }: StepProps) {
  const { districts, upazilas } = useLocationOptions(draft.districtId);
  return (
    <>
      <OrderField icon={UserIcon}>
        <input value={draft.fullName} onChange={(event) => setDraft({ fullName: event.target.value })} maxLength={100} placeholder="আপনার নাম (NID অনুযায়ী)" className={fieldControlClass} />
      </OrderField>
      <OrderField icon={UserIcon}>
        <input value={draft.fatherName} onChange={(event) => setDraft({ fatherName: event.target.value })} maxLength={100} placeholder="বাবার নাম" className={fieldControlClass} />
      </OrderField>
      <OrderField icon={UserIcon}>
        <input value={draft.motherName} onChange={(event) => setDraft({ motherName: event.target.value })} maxLength={100} placeholder="মায়ের নাম" className={fieldControlClass} />
      </OrderField>
      {editablePhone ? (
        <>
          {/* Add provider: the office types the number that becomes the account (owner, 2026-12-10). +88 is fixed
              and 11 digits are typed with the leading 0, as everywhere else in the app. */}
          <OrderField icon={Call02Icon}>
            <span className="shrink-0 text-[14px] font-semibold text-muted">+88</span>
            <input
              value={draft.contactPhone}
              onChange={(event) => setDraft({ contactPhone: event.target.value.replace(/\D/g, '').slice(0, 11) })}
              readOnly={isPhoneLocked}
              inputMode="numeric"
              aria-label="ফোন নম্বর"
              placeholder="01XXXXXXXXX"
              className={`${fieldControlClass} ${isPhoneLocked ? 'cursor-not-allowed text-muted' : ''}`}
            />
            {isPhoneLocked && <HugeiconsIcon icon={LockIcon} size={16} className="shrink-0 text-muted" />}
          </OrderField>
          <p className="mt-[4px] text-[12px] font-medium text-muted">
            {isPhoneLocked ? 'অ্যাকাউন্ট এই নম্বরে তৈরি হয়ে গেছে, এখন আর বদলানো যাবে না।' : 'এই নম্বরেই প্রোভাইডার OTP দিয়ে লগইন করবে।'}
          </p>
        </>
      ) : (
        <>
          <OrderField icon={Call02Icon}>
            {/* The login number: it identifies the account (and every role on it), so it cannot be changed here. */}
            <input value={draft.contactPhone} readOnly aria-readonly="true" aria-label="ফোন নম্বর" className={`${fieldControlClass} cursor-not-allowed text-muted`} />
            <HugeiconsIcon icon={LockIcon} size={16} className="shrink-0 text-muted" />
          </OrderField>
          <p className="mt-[4px] text-[12px] font-medium text-muted">লগইনের নম্বর, বদলানো যাবে না।</p>
        </>
      )}

      <p className="mt-[20px] text-[13px] font-semibold text-ink">লিঙ্গ</p>
      <div className="mt-[8px] flex gap-[8px]" role="radiogroup" aria-label="লিঙ্গ">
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

      <p className="mt-[20px] text-[13px] font-semibold text-ink">ঠিকানা (NID অনুযায়ী)</p>
      <OrderSelect
        icon={Location01Icon}
        placeholder="জেলা"
        value={draft.districtId ? String(draft.districtId) : ''}
        options={districts.map((item) => ({ value: String(item.id), label: item.bnName || item.name }))}
        onChange={(value) => setDraft({ districtId: value ? Number(value) : null, upazilaId: null })}
      />
      <OrderSelect
        icon={Location01Icon}
        placeholder="উপজেলা"
        value={draft.upazilaId ? String(draft.upazilaId) : ''}
        disabled={!draft.districtId}
        options={upazilas.map((item) => ({ value: String(item.id), label: item.bnName || item.name }))}
        onChange={(value) => setDraft({ upazilaId: value ? Number(value) : null })}
      />
      <OrderField icon={Location01Icon}>
        <input value={draft.postCode} onChange={(event) => setDraft({ postCode: event.target.value.replace(/\D/g, '').slice(0, 4) })} inputMode="numeric" placeholder="পোস্ট কোড (৪ সংখ্যা)" className={fieldControlClass} />
      </OrderField>
      <OrderField icon={Home01Icon}>
        <input value={draft.addressDetail} onChange={(event) => setDraft({ addressDetail: event.target.value })} maxLength={300} placeholder="গ্রাম / রোড / বাসা নম্বর" className={fieldControlClass} />
      </OrderField>
    </>
  );
}

/* Step 2: the NID number, both sides of the card and a photo of the provider. */
export function DocumentsStep({ draft, setDraft, upload = providerKycService.uploadDocument }: StepProps & { upload?: KycUpload }) {
  return (
    <>
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.nidNumber} onChange={(event) => setDraft({ nidNumber: event.target.value.replace(/[^\d\s]/g, '') })} inputMode="numeric" maxLength={20} placeholder="NID নম্বর (১০, ১৩ বা ১৭ সংখ্যা)" className={fieldControlClass} />
      </OrderField>
      {draft.nidNumber.trim() !== '' && !isNid(draft.nidNumber) && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">NID নম্বর ১০, ১৩ বা ১৭ সংখ্যার হয়।</p>}
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.tradeLicenseNo} onChange={(event) => setDraft({ tradeLicenseNo: event.target.value })} maxLength={40} placeholder="ট্রেড লাইসেন্স নম্বর (থাকলে)" className={fieldControlClass} />
      </OrderField>
      <div className="mt-[18px] grid grid-cols-3 gap-[8px]">
        <DocumentUpload label="NID সামনে" fileKey={draft.nidFrontKey} upload={upload} onUploaded={(nidFrontKey) => setDraft({ nidFrontKey })} />
        <DocumentUpload label="NID পেছনে" fileKey={draft.nidBackKey} upload={upload} onUploaded={(nidBackKey) => setDraft({ nidBackKey })} />
        <DocumentUpload label="নিজের ছবি" fileKey={draft.selfieKey} upload={upload} onUploaded={(selfieKey) => setDraft({ selfieKey })} isPhoto />
      </div>
      <p className="mt-[8px] text-[12px] font-medium text-muted">ছবি স্পষ্ট হতে হবে, লেখা পড়া যায় এমন। শুধু আপনি আর এডমিন এই ছবি দেখতে পারবে।</p>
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
      <p className="mt-[4px] text-[12px] font-medium text-muted">আপনার নম্বরে না পেলে পরিবারের এই নম্বরগুলোতে যোগাযোগ করা হবে। নিজের নম্বর দেবেন না। ({draft.contacts.length}/৩)</p>
      {draft.contacts.map((contact, index) => (
        <div key={index} className="mt-[10px] rounded-[12px] border border-line bg-white px-[12px] pb-[12px]">
          <div className="flex items-center justify-between pt-[10px]">
            <span className="text-[13px] font-semibold text-ink">যোগাযোগ {BN_DIGITS[index]}</span>
            {draft.contacts.length > 2 && (
              <button type="button" onClick={() => setDraft({ contacts: draft.contacts.filter((_, i) => i !== index) })} aria-label="মুছুন" className="cursor-pointer text-muted hover:text-[#d64545]">
                <HugeiconsIcon icon={Delete02Icon} size={18} />
              </button>
            )}
          </div>
          <OrderField icon={UserIcon}>
            <input value={contact.name} onChange={(event) => setContact(index, { name: event.target.value })} maxLength={60} placeholder="নাম" className={fieldControlClass} />
          </OrderField>
          <OrderSelect icon={UserIcon} placeholder="সম্পর্ক" value={contact.relation} options={RELATIONS.map((relation) => ({ value: relation, label: relation }))} onChange={(value) => setContact(index, { relation: value })} />
          <OrderField icon={Call02Icon}>
            <input value={contact.phone} onChange={(event) => setContact(index, { phone: event.target.value })} inputMode="tel" maxLength={16} placeholder="মোবাইল নম্বর (01XXXXXXXXX)" className={fieldControlClass} />
          </OrderField>
          {contact.phone.trim() !== '' && !isBdMobile(contact.phone) && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">সঠিক মোবাইল নম্বর লিখুন।</p>}
        </div>
      ))}
      {draft.contacts.length < 3 && (
        <button type="button" onClick={() => setDraft({ contacts: [...draft.contacts, EMPTY_CONTACT] })} className="mt-[10px] flex cursor-pointer items-center gap-[6px] text-[14px] font-semibold text-primary">
          <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2.5} />
          আরেকটি নম্বর যোগ করুন
        </button>
      )}

      {/* A last look before sending. */}
      <div className="mt-[20px] rounded-[12px] bg-surface p-[12px] text-[13px] font-medium text-ink">
        <p className="mb-[6px] text-[13px] font-semibold">জমা দেওয়ার আগে মিলিয়ে নিন</p>
        <p>{draft.fullName} · {gender}</p>
        <p className="text-muted">বাবা: {draft.fatherName} · মা: {draft.motherName}</p>
        <p className="text-muted">ফোন: {draft.contactPhone} · NID: {draft.nidNumber}</p>
        <p className="text-muted">ঠিকানা: {[draft.addressDetail, homeArea, draft.postCode].filter(Boolean).join(', ')}</p>
      </div>
    </>
  );
}

/* One private picture: tap to choose, it uploads at once and shows from the server. */
function DocumentUpload({ label, fileKey, onUploaded, isPhoto = false, upload: uploadFile }: { label: string; fileKey: string; onUploaded: (key: string) => void; isPhoto?: boolean; upload: KycUpload }) {
  const upload = useMutation({
    mutationFn: uploadFile,
    onSuccess: (result) => onUploaded(result.key),
    onError: (error) => toast.error(apiError(error, 'ছবি আপলোড হয়নি।')),
  });

  return (
    <label className="flex cursor-pointer flex-col items-center gap-[6px]">
      <span className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[10px] border ${fileKey ? 'border-primary' : 'border-dashed border-chip'} bg-surface`}>
        {fileKey ? <KycImage key={fileKey} fileKey={fileKey} alt={label} className="size-full" /> : <HugeiconsIcon icon={isPhoto ? Camera01Icon : IdentityCardIcon} size={26} className="text-muted" />}
        {upload.isPending && <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-[12px] font-semibold text-ink">আপলোড...</span>}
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
            toast.error('ছবি 20MB-এর কম হতে হবে।');
            return;
          }
          upload.mutate(file);
        }}
      />
    </label>
  );
}
