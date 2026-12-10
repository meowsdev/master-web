'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Store01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { adminMembersService } from '@/services/admin-members.service';
import { KycGender, providerKycService } from '@/services/provider-kyc.service';
import { providerTermsService } from '@/services/provider-terms.service';
import { useSupportChatStore } from '@/store/useSupportChatStore';
import { AreaPicker } from '../member/AdminKycFillPanel';
import {
  BN_DIGITS,
  ContactsStep,
  DocumentsStep,
  KycDraft,
  PersonalStep,
  ProviderTermsView,
  STEPS,
  StepBar,
  emptyKycDraft,
  kycMissingByStep,
} from '../../kyc/ProviderKycPanel';

type Area = { districtId: number; upazilaId: number; name?: string | null };

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** 11 digits starting with 01, as the app asks for everywhere; sent as +8801XXXXXXXXX. */
const isBdPhone = (local: string) => /^01[3-9]\d{8}$/.test(local);

/*
 * Add provider, from the admin's or counselor's Support list: the very same form a customer gets when they press
 * "Switch to Provider" — the same four steps and the same provider terms at the end — with one difference: here the
 * office types the phone number, instead of it being the login number (owner, 2026-12-10).
 *
 * The account itself is made when step 1 is done, because the NID pictures of step 2 are uploaded onto it. After that
 * the number is shown but locked: it is the account's identity. Saving at the end fills in the whole KYC and verifies
 * it at once, so the provider can start working.
 */
/** An account that already exists and is being given a provider side ("Switch to Provider" on a technician). */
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

export function AdminAddProviderPanel({ adminId, onClose, existing, title = 'Add provider' }: { adminId: string; onClose: () => void; existing?: ExistingMember; title?: string }) {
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
  // The account. Already there when an existing member is being made a provider; otherwise made after step 1.
  const [memberId, setMemberId] = useState<string | null>(existing?.userId ?? null);
  // Their provider side has to exist before step 2's pictures can be uploaded onto it.
  const [hasProviderSide, setHasProviderSide] = useState(!existing);
  const [isCreating, setIsCreating] = useState(false);
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const termsQuery = useQuery({ queryKey: ['provider-terms-current'], queryFn: providerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  const missingByStep = kycMissingByStep(draft, areas.length > 0);
  // Step 1 also needs the number, which the provider's own form never asks for.
  const stepMissing = (index: number) => (index === 0 && !isBdPhone(draft.contactPhone) ? ['ফোন নম্বর', ...missingByStep[0]] : missingByStep[index]);
  const missing = stepMissing(draft.step);
  const isLast = draft.step === STEPS.length - 1;
  const canOpenStep = (index: number) => Array.from({ length: index }, (_, step) => stepMissing(step)).every((items) => items.length === 0);

  /**
   * Step 1 done: the account (or, for someone who already has one, their provider side) is made, so the pictures of
   * step 2 have somewhere to go.
   */
  const createAccount = async () => {
    if (isCreating) return false;
    if (existing) {
      if (hasProviderSide) return true;
      setIsCreating(true);
      try {
        await providerKycService.applyForMember(existing.userId);
        setHasProviderSide(true);
        return true;
      } catch (error) {
        toast.error(apiError(error, 'প্রোভাইডার সাইড খোলা যায়নি।'));
        return false;
      } finally {
        setIsCreating(false);
      }
    }
    if (memberId) return true;
    setIsCreating(true);
    try {
      const created = await adminMembersService.createMember('PROVIDER', {
        mobileNumber: `+88${draft.contactPhone}`,
        name: draft.fullName.trim(),
        ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
        ...(draft.districtId !== null && draft.upazilaId !== null ? { districtId: draft.districtId, upazilaId: draft.upazilaId } : {}),
      });
      setMemberId(created.id);
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      toast.success('অ্যাকাউন্ট তৈরি হয়েছে। বাকি ধাপগুলো পূরণ করুন।');
      return true;
    } catch (error) {
      toast.error(apiError(error, 'অ্যাকাউন্ট তৈরি করা যায়নি।'));
      return false;
    } finally {
      setIsCreating(false);
    }
  };

  const verify = useMutation({
    mutationFn: () =>
      providerKycService.verifyForMember(memberId!, {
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
        emergencyContacts: draft.contacts.map((contact) => ({ name: contact.name.trim(), relation: contact.relation, phone: contact.phone.trim() })),
        serviceAreas: areas.map(({ districtId, upazilaId }) => ({ districtId, upazilaId })),
        // Read with the provider and accepted on their behalf, exactly as they accept before their own send.
        acceptTerms: true,
        termsVersion: String(termsQuery.data?.version ?? ''),
      }),
    onSuccess: () => {
      toast.success(existing ? 'প্রোভাইডার সাইড তৈরি ও ভেরিফাই হয়েছে।' : 'প্রোভাইডার যোগ ও ভেরিফাই হয়েছে। এখন অর্ডার পাবে।');
      void queryClient.invalidateQueries({ queryKey: ['support-directory', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, memberId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-kyc', adminId, memberId] });
      if (memberId && !existing) selectMember({ id: memberId, role: 'PROVIDER', name: draft.fullName.trim() || `+88${draft.contactPhone}`, roleLabel: 'Provider', photo: null });
      onClose();
    },
    onError: (error) => {
      // New terms were published while the form was open: show those, to be read and accepted.
      if ((error as { response?: { status?: number } })?.response?.status === 409) {
        setHasAcceptedTerms(false);
        void termsQuery.refetch();
        toast.info('শর্তাবলি বদলেছে। নতুনগুলো পড়ে আবার মেনে নিন।');
        return;
      }
      toast.error(apiError(error, 'সেভ করা যায়নি।'));
    },
  });

  if (isReadingTerms)
    return (
      <SidePanelShell title={title} onClose={onClose}>
        <ProviderTermsView
          terms={termsQuery.data ?? null}
          isLoadingTerms={termsQuery.isLoading}
          hasAccepted={hasAcceptedTerms}
          onAcceptedChange={setHasAcceptedTerms}
          isSending={verify.isPending}
          onBack={() => setIsReadingTerms(false)}
          onConfirm={() => verify.mutate()}
          confirmLabel="সেভ ও ভেরিফাই করুন"
          intro="প্রোভাইডারকে নিচের শর্তগুলো পড়ে শোনান। তিনি রাজি হলে টিক দিয়ে সেভ করুন।"
          acceptLabel="প্রোভাইডার উপরের সব শর্ত পড়েছেন / শুনেছেন, বুঝেছেন এবং মেনে নিয়েছেন। তার কাজ ও আচরণের সম্পূর্ণ দায়ভার তার নিজের।"
        />
      </SidePanelShell>
    );

  return (
    <SidePanelShell title={title} onClose={onClose}>
      <div className="pb-[24px]">
        <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
          {existing
            ? 'প্রোভাইডার নিজে “Switch to Provider” দিলে যে চারটি ধাপ পূরণ করে, হুবহু সেই ধাপগুলোই এখানে তার হয়ে পূরণ করুন। যা আগে থেকে জানা আছে তা বসানো আছে, বাকিটা পূরণ করুন। শেষে শর্তাবলি মেনে নিলে তার প্রোভাইডার সাইড ভেরিফাইড হয়ে যাবে; সে নিজে Switch Account দিয়ে প্রোভাইডার হিসেবে ঢুকবে।'
            : 'প্রোভাইডার নিজে “Switch to Provider” দিলে যে চারটি ধাপ পূরণ করে, হুবহু সেই ধাপগুলোই এখানে তার হয়ে পূরণ করুন। শুধু ফোন নম্বরটা এখানে আপনি লিখবেন। শেষে শর্তাবলি মেনে নিলে সাথে সাথে ভেরিফাইড হবে।'}
        </p>

        <StepBar current={draft.step} isDone={(index) => stepMissing(index).length === 0 && index < draft.step} canOpen={canOpenStep} onOpen={(step) => setDraft({ step })} />

        <h3 className="mt-[18px] text-[16px] font-semibold text-ink">
          ধাপ {BN_DIGITS[draft.step]}: {STEPS[draft.step]}
        </h3>

        {draft.step === 0 && (
          <>
            <PersonalStep draft={draft} setDraft={setDraft} editablePhone isPhoneLocked={memberId !== null} />
            <OrderField icon={Store01Icon}>
              <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} maxLength={120} placeholder="কোম্পানি / দোকানের নাম (থাকলে)" className={fieldControlClass} />
            </OrderField>
          </>
        )}
        {draft.step === 1 && memberId && hasProviderSide && <DocumentsStep draft={draft} setDraft={setDraft} upload={(file) => providerKycService.uploadForMember(memberId, file)} />}
        {draft.step === 2 && (
          <>
            <p className="mt-[4px] text-[12px] font-medium text-muted">যেসব উপজেলায় গিয়ে কাজ করবেন সেগুলো বেছে নিন। এই এলাকার অর্ডারই তার কাছে যাবে।</p>
            <AreaPicker areas={areas} onChange={setAreas} />
          </>
        )}
        {draft.step === 3 && <ContactsStep draft={draft} setDraft={setDraft} />}

        <div className="mt-[28px] flex items-center gap-[10px]">
          {draft.step > 0 && (
            <button type="button" onClick={() => setDraft({ step: draft.step - 1 })} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
              পেছনে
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
            {isCreating ? 'তৈরি হচ্ছে...' : isLast ? 'শর্তাবলি ও ভেরিফাই' : 'পরবর্তী'}
          </button>
        </div>
        {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">বাকি আছে: {missing.join(', ')}</p>}
      </div>
    </SidePanelShell>
  );
}
