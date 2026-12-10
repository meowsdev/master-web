'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Location01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { useAdminMember } from '@/hooks/useAdminMember';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { KycGender, MemberKyc, providerKycService } from '@/services/provider-kyc.service';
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
  localPhone,
} from '../../kyc/ProviderKycPanel';
import { providerTermsService } from '@/services/provider-terms.service';

import { LoadingState } from '@/components/ui/BrandLoader';
type Area = { districtId: number; upazilaId: number; name?: string | null };

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** The form started from what the provider already sent (if anything), else empty with their login number. */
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
 * Admin: fill in a provider's whole KYC and verify it at once, e.g. to get them working before they have opened the
 * app. The same fields and checks as the provider's own form, the pictures uploaded on their behalf (they are the
 * provider's files), and the areas they work in. Saved as approved; the provider reads and accepts the provider terms
 * themselves on their first visit.
 */
export function AdminKycFillPanel({ adminId, memberId, onClose }: { adminId: string; memberId: string; onClose: () => void }) {
  const { data: member } = useAdminMember(adminId, memberId);
  const { data: info, isLoading, isError } = useQuery({ queryKey: ['admin-member-kyc', adminId, memberId], queryFn: () => providerKycService.getForMember(memberId) });

  return (
    <SidePanelShell title="KYC পূরণ করে ভেরিফাই" onClose={onClose}>
      {(isLoading || !member) && !isError && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">তথ্য আনা যায়নি।</p>}
      {info && member && (
        <FillForm
          adminId={adminId}
          memberId={memberId}
          info={info}
          initialAreas={(member.provider?.areas ?? []).map(({ districtId, upazilaId, name }) => ({ districtId, upazilaId, name }))}
          onDone={onClose}
        />
      )}
    </SidePanelShell>
  );
}

function FillForm({ adminId, memberId, info, initialAreas, onDone }: { adminId: string; memberId: string; info: MemberKyc; initialAreas: Area[]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [draft, setDraftState] = useState<KycDraft>(() => draftFrom(info));
  const setDraft = (change: Partial<KycDraft>) => setDraftState((current) => ({ ...current, ...change }));
  const [areas, setAreas] = useState<Area[]>(initialAreas);
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  // The terms in force, fetched when they are about to be read (an admin may have changed them).
  const termsQuery = useQuery({ queryKey: ['provider-terms-current'], queryFn: providerTermsService.current, enabled: isReadingTerms, staleTime: 0 });

  // The same four steps, with the same per-step checks, as the provider's own form.
  const missingByStep = kycMissingByStep(draft, areas.length > 0);
  const missing = missingByStep[draft.step];
  const isLast = draft.step === STEPS.length - 1;
  const canOpenStep = (index: number) => missingByStep.slice(0, index).every((items) => items.length === 0);

  const verify = useMutation({
    mutationFn: () =>
      providerKycService.verifyForMember(memberId, {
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
        // Accepted here, on the provider's behalf, exactly as the provider accepts before their own send.
        acceptTerms: true,
        termsVersion: String(termsQuery.data?.version ?? ''),
      }),
    onSuccess: () => {
      toast.success('KYC পূরণ ও ভেরিফাই হয়েছে। প্রোভাইডার এখন অর্ডার পাবে।');
      void queryClient.invalidateQueries({ queryKey: ['admin-member-kyc', adminId, memberId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, memberId] });
      onDone();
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

  /* After step 4: the provider terms, read with the provider and accepted on their behalf, then Save & verify. */
  if (isReadingTerms)
    return (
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
    );

  return (
    <div className="pb-[24px]">
      <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
        প্রোভাইডার নিজে যে চারটি ধাপ পূরণ করে, হুবহু সেই ধাপগুলোই এখানে তার হয়ে পূরণ করুন। শেষে শর্তাবলি পড়ে মেনে নিলে সাথে সাথে ভেরিফাইড হবে এবং অর্ডার পাবে।
      </p>

      <StepBar current={draft.step} isDone={(index) => missingByStep[index].length === 0 && index < draft.step} canOpen={canOpenStep} onOpen={(step) => setDraft({ step })} />

      <h3 className="mt-[18px] text-[16px] font-semibold text-ink">
        ধাপ {BN_DIGITS[draft.step]}: {STEPS[draft.step]}
      </h3>
      {draft.step === 0 && <PersonalStep draft={draft} setDraft={setDraft} />}
      {draft.step === 1 && <DocumentsStep draft={draft} setDraft={setDraft} upload={(file) => providerKycService.uploadForMember(memberId, file)} />}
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
          disabled={missing.length > 0}
          onClick={() => {
            if (!isLast) return setDraft({ step: draft.step + 1 });
            // Not saved yet: the terms come first, read and accepted every time.
            setHasAcceptedTerms(false);
            setIsReadingTerms(true);
          }}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isLast ? 'শর্তাবলি ও ভেরিফাই' : 'পরবর্তী'}
        </button>
      </div>
      {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">বাকি আছে: {missing.join(', ')}</p>}
    </div>
  );
}

/* The provider's work areas: pick a district, tick its upazilas; each chosen one shows as a removable chip. */
export function AreaPicker({ areas, onChange }: { areas: Area[]; onChange: (areas: Area[]) => void }) {
  const [districtId, setDistrictId] = useState<number | null>(null);
  const { districts, upazilas } = useLocationOptions(districtId);
  const isChosen = (upazilaId: number) => areas.some((area) => area.upazilaId === upazilaId);
  const toggle = (upazila: { id: number; districtId: number; bnName: string; name: string }) =>
    onChange(isChosen(upazila.id) ? areas.filter((area) => area.upazilaId !== upazila.id) : [...areas, { districtId: upazila.districtId, upazilaId: upazila.id, name: upazila.bnName || upazila.name }]);

  return (
    <>
      {areas.length > 0 && (
        <div className="mt-[10px] flex flex-wrap gap-[6px]">
          {areas.map((area) => (
            <span key={area.upazilaId} className="flex items-center gap-[4px] rounded-full bg-secondary px-[10px] py-[4px] text-[12px] font-semibold text-ink">
              {area.name ?? area.upazilaId}
              <button type="button" aria-label="বাদ দিন" onClick={() => onChange(areas.filter((item) => item.upazilaId !== area.upazilaId))} className="cursor-pointer">
                <HugeiconsIcon icon={Cancel01Icon} size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <OrderSelect
        icon={Location01Icon}
        placeholder="জেলা বেছে নিন"
        value={districtId ? String(districtId) : ''}
        options={districts.map((item) => ({ value: String(item.id), label: item.bnName || item.name }))}
        onChange={(value) => setDistrictId(value ? Number(value) : null)}
      />
      {districtId && (
        <div className="mt-[10px] grid max-h-[200px] grid-cols-2 gap-[6px] overflow-y-auto rounded-[10px] border border-line bg-white p-[10px]">
          {upazilas.map((upazila) => (
            <label key={upazila.id} className="flex cursor-pointer items-center gap-[6px] text-[13px] font-medium text-ink">
              <input type="checkbox" checked={isChosen(upazila.id)} onChange={() => toggle(upazila)} className="size-[16px] accent-primary" />
              {upazila.bnName || upazila.name}
            </label>
          ))}
        </div>
      )}
      {areas.length === 0 && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">অন্তত একটি উপজেলা বেছে নিন।</p>}
    </>
  );
}
