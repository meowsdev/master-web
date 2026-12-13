'use client';

import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useServiceAreaLabel } from '@/hooks/useServiceAreaLabel';
import { partnerKycService } from '@/services/partner-kyc.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { KycImage } from '../../kyc/KycImage';
import { KycStatusCard } from '../../kyc/KycStatusCard';
import { Fact, Section, formatDate } from './MemberParts';

import { LoadingState } from '@/components/ui/BrandLoader';
const GENDER_LABEL: Record<string, string> = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' };

/** Common reasons to send a verification back, one tap each. */
const REJECT_REASONS = [
  'The NID picture is unclear.',
  'Pictures of both sides of the NID are needed.',
  'The selfie is unclear or does not match the NID.',
  'The name does not match the NID.',
  'The NID number is wrong.',
  'The address is incomplete.',
  'The emergency contact number could not be reached.',
];

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/*
 * Staff: a partner's verification on their details panel: who they are, where they live, the NID and their photo
 * side by side, and the family numbers to call. An admin approves it, or rejects it with the reason the partner sees.
 */
export function PartnerKycSection({ adminId, memberId, canReview }: { adminId: string; memberId: string; canReview: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ['admin-member-kyc', adminId, memberId];
  const { data, isLoading, isError } = useQuery({ queryKey, queryFn: () => partnerKycService.getForMember(memberId) });
  const [reason, setReason] = useState('');
  const [needsReason, setNeedsReason] = useState(false);
  const openPanel = useOrderPanelStore((state) => state.open);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const kyc = data?.kyc ?? null;
  const homeArea = useServiceAreaLabel(kyc?.districtId, kyc?.upazilaId);

  const review = useMutation({
    mutationFn: (status: 'APPROVED' | 'REJECTED') => partnerKycService.review(kyc!.id, status, reason.trim() || undefined),
    onSuccess: (_result, status) => {
<<<<<<< Updated upstream
      toast.success(status === 'APPROVED' ? 'ভেরিফিকেশন অনুমোদিত। পার্টনার এখন অর্ডার পাবে।' : 'ফেরত পাঠানো হয়েছে, পার্টনার কারণ দেখবে।');
=======
      toast.success(status === 'APPROVED' ? 'Verification approved. The partner now gets orders.' : 'Sent back; the partner sees the reason.');
>>>>>>> Stashed changes
      setReason('');
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', adminId, memberId] });
      // The rail's request count and the partners list's request chip.
      void queryClient.invalidateQueries({ queryKey: ['kyc-request-count'] });
      void queryClient.invalidateQueries({ queryKey: ['support-directory'] });
      // Approved: they now have a level (Level 0) and show in the Levels list.
      void queryClient.invalidateQueries({ queryKey: ['level-partners'] });
    },
    onError: (error) => toast.error(apiError(error, 'It could not be done.')),
  });

  return (
    <Section title="Verification (KYC)">
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">Could not load the verification.</p>}
      {data && <KycStatusCard info={data} />}
<<<<<<< Updated upstream
      {data && !kyc && <p className="mt-[8px] text-[13px] font-medium text-muted">এখনো জমা দেয়নি।</p>}
=======
      {data && !kyc && <p className="mt-[8px] text-[13px] font-medium text-muted">Nothing has been submitted yet.</p>}
>>>>>>> Stashed changes
      {/* Admin: enter the whole KYC for them and verify at once (e.g. a partner who has not opened the app yet). */}
      {data && canReview && kyc?.status !== 'APPROVED' && (
        <button
          type="button"
          onClick={() => openPanel(memberId, 'adminKycFill')}
          className="mt-[10px] h-[40px] w-full cursor-pointer rounded-[10px] border border-primary bg-white text-[14px] font-semibold text-primary hover:bg-secondary/40"
        >
          {kyc ? 'Correct the details and verify it yourself' : 'Fill in the KYC and verify'}
        </button>
      )}

      {kyc && (
        <>
          <div className="mt-[12px] grid grid-cols-3 gap-[8px]">
            {[
              { key: kyc.nidFrontUrl, label: 'NID front' },
              { key: kyc.nidBackUrl, label: 'NID back' },
              { key: kyc.selfieUrl, label: 'Selfie' },
            ].map((picture) => (
              <figure key={picture.label} className="flex flex-col gap-[4px]">
                {picture.key ? (
                  <KycImage key={picture.key} fileKey={picture.key} alt={picture.label} className="aspect-[4/3] w-full rounded-[8px]" zoomable />
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center rounded-[8px] bg-surface text-[11px] text-muted">None</div>
                )}
                <figcaption className="text-center text-[11px] font-semibold text-muted">{picture.label}</figcaption>
              </figure>
            ))}
          </div>

          <div className="mt-[8px]">
            <Fact label="Name (NID)">{kyc.fullName ?? '—'}</Fact>
            {kyc.fatherName && <Fact label="Father">{kyc.fatherName}</Fact>}
            {kyc.motherName && <Fact label="Mother">{kyc.motherName}</Fact>}
            {kyc.gender && <Fact label="Gender">{GENDER_LABEL[kyc.gender] ?? kyc.gender}</Fact>}
            {kyc.contactPhone && (
              <Fact label="Contact phone">
                <a href={`tel:${kyc.contactPhone}`} className="text-primary">{kyc.contactPhone}</a>
              </Fact>
            )}
            <Fact label="NID">{kyc.nidNumber ?? '—'}</Fact>
            {kyc.tradeLicenseNo && <Fact label="Trade license">{kyc.tradeLicenseNo}</Fact>}
            <Fact label="NID address">{[kyc.addressDetail, homeArea, kyc.postCode].filter(Boolean).join(', ') || '—'}</Fact>
            {kyc.submittedAt && <Fact label="Sent">{formatDate(kyc.submittedAt)}</Fact>}
            <Fact label="Partner terms">{kyc.termsAcceptedAt ? `Accepted ${formatDate(kyc.termsAcceptedAt)} (v${kyc.termsVersion ?? '?'})` : 'Not accepted'}</Fact>
            {kyc.reviewedAt && <Fact label="Reviewed">{formatDate(kyc.reviewedAt)}</Fact>}
          </div>

          <p className="mb-[6px] mt-[12px] text-[13px] font-semibold text-ink">Emergency contact</p>
          <ul className="flex flex-col gap-[6px]">
            {kyc.emergencyContacts.map((contact) => (
              <li key={contact.phone} className="flex items-center justify-between gap-[8px] rounded-[10px] bg-surface px-[10px] py-[8px] text-[13px]">
                <span className="min-w-0 truncate font-semibold text-ink">
                  {contact.name} <span className="font-medium text-muted">({contact.relation})</span>
                </span>
                <a href={`tel:${contact.phone}`} className="shrink-0 font-semibold text-primary">{contact.phone}</a>
              </li>
            ))}
          </ul>

          {canReview && kyc.status === 'PENDING' && (
            <div className="mt-[14px]">
<<<<<<< Updated upstream
              <p className="mb-[6px] text-[13px] font-semibold text-ink">ফেরত পাঠালে কারণ (পার্টনার দেখবে)</p>
=======
              <p className="mb-[6px] text-[13px] font-semibold text-ink">Reason for sending it back (the partner sees it)</p>
>>>>>>> Stashed changes
              {/* One tap fills a common reason; it can still be edited or added to. */}
              <div className="mb-[8px] flex flex-wrap gap-[6px]">
                {REJECT_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setReason((current) => (current.trim() ? `${current.trim()} ${preset}` : preset).slice(0, 300));
                      setNeedsReason(false);
                    }}
                    className="cursor-pointer rounded-full border border-chip px-[10px] py-[4px] text-[12px] font-semibold text-muted hover:border-secondary hover:bg-secondary hover:text-ink"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className={`rounded-[10px] border bg-white px-[12px] py-[8px] ${needsReason ? 'border-[#d64545]' : 'border-line'}`}>
                <textarea
                  ref={reasonRef}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    if (event.target.value.trim()) setNeedsReason(false);
                  }}
                  rows={2}
                  maxLength={300}
                  placeholder="Write what has to be corrected"
                  className={`${fieldControlClass} resize-none`}
                />
              </div>
              {needsReason && <p className="mt-[4px] text-[12px] font-semibold text-[#d64545]">To send it back, write a reason or pick one above.</p>}
              <div className="mt-[10px] flex gap-[8px]">
                <button
                  type="button"
                  disabled={review.isPending}
                  onClick={() => {
                    // Never a silent dead button: without a reason, say so and put the cursor in the box.
                    if (!reason.trim()) {
                      setNeedsReason(true);
                      reasonRef.current?.focus();
                      return;
                    }
                    review.mutate('REJECTED');
                  }}
                  className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Send it back
                </button>
                <button
                  type="button"
                  disabled={review.isPending}
                  onClick={() => review.mutate('APPROVED')}
                  className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
                >
                  Approve
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Section>
  );
}
