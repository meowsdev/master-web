'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { partnerKycService } from '@/services/partner-kyc.service';
import { PartnerKycSection } from '../admin/member/PartnerKycSection';

/*
 * Staff, in a partner's support chat: their sent verification, in full (pictures, details, family numbers), with
 * Approve / Send back right here, so nobody has to open the side panel. The details panel still has the same.
 * Shown while the request waits for an admin; after a decision it stays (with the result) until the chat is left.
 */
export function KycRequestChatCard({ staffId, memberId, canReview }: { staffId: string; memberId: string; canReview: boolean }) {
  // The same query as the details panel's section, so both always show the same thing.
  const { data } = useQuery({
    queryKey: ['admin-member-kyc', staffId, memberId],
    queryFn: () => partnerKycService.getForMember(memberId),
    retry: false,
    refetchInterval: 30000,
  });
  const isRequest = data?.kyc?.status === 'PENDING' && Boolean(data.kyc.submittedAt);
  const [wasRequest, setWasRequest] = useState(false);
  // Keeps the card (now showing the decision) after an Approve or Send back, instead of it vanishing.
  if (isRequest && !wasRequest) setWasRequest(true);
  if (!isRequest && !wasRequest) return null;

  return (
    <div className="w-full max-w-[520px] self-center rounded-[16px] border border-primary bg-white px-[16px] pt-[12px]">
<<<<<<< Updated upstream
      <p className="text-[15px] font-semibold text-ink">ভেরিফিকেশন রিকোয়েস্ট</p>
      <p className="text-[13px] font-medium text-muted">পার্টনার যাচাইয়ের জন্য তথ্য জমা দিয়েছে। এখান থেকেই দেখে Approve বা ফেরত পাঠাতে পারবেন।</p>
=======
      <p className="text-[15px] font-semibold text-ink">Verification request</p>
      <p className="text-[13px] font-medium text-muted">The partner has submitted their details for verification. You can review them here and approve or send them back.</p>
>>>>>>> Stashed changes
      <div className="mt-[8px]">
        <PartnerKycSection adminId={staffId} memberId={memberId} canReview={canReview} />
      </div>
    </div>
  );
}
