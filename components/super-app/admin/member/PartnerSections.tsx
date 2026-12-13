import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useState } from 'react';
import { useRemovePartnerSpecialist } from '@/hooks/useAdminMember';
import { StaffAddSpecialistForm } from './StaffAddSpecialistForm';
import { useDecideDueCash, usePartnerDuePayments } from '@/hooks/useDueCash';
import { DuePaymentHistory } from '../../partner/earnings/DuePaymentHistory';
import { MemberDetails } from '@/types/admin-member.types';
import type { PartnerLevel } from '@/types/partner-earnings.types';
import { LEVEL_LABEL } from '../../partner/earnings/earnings-format';
import { Fact, OrderCounts, Section, StatusBadges, formatDate } from './MemberParts';
import { ModeratedReviewList } from './ModeratedReviewList';

/* A partner: business info, standing, areas, and the specialists who work under them. */
export function PartnerSections({
  partner,
  adminId,
  partnerUserId,
}: {
  partner: NonNullable<MemberDetails['partner']>;
  adminId: string;
  /** The partner's user id: every office staff may add a specialist to their team or take one out (owner, 2026-12-09). */
  partnerUserId: string;
}) {
  const removeSpecialist = useRemovePartnerSpecialist(adminId, partnerUserId);
  const [isAdding, setIsAdding] = useState(false);
  // What they paid the company for their due, online and in cash (owner, 2026-12-09).
  const { data: duePayments = [] } = usePartnerDuePayments(adminId, partnerUserId);
  const decideCash = useDecideDueCash(adminId, null);
  const askRemove = (profileId: string, name: string) => {
<<<<<<< Updated upstream
    if (window.confirm(`${name}-কে এই পার্টনারের টিম থেকে সরাবেন? অ্যাকাউন্ট থাকবে, শুধু এই পার্টনারের অধীনে আর থাকবে না।`)) removeSpecialist.mutate(profileId);
=======
    if (window.confirm(`Remove ${name} from this partner's team? The account stays; they are just no longer under this partner.`)) removeSpecialist.mutate(profileId);
>>>>>>> Stashed changes
  };
  return (
    <>
      <Section title="Partner">
        {partner.companyName && <Fact label="Company">{partner.companyName}</Fact>}
        <Fact label="Level">{LEVEL_LABEL[partner.level as PartnerLevel] ?? partner.level}</Fact>
        <Fact label="Rating">{partner.rating > 0 ? `★ ${partner.rating.toFixed(1)}` : 'New'}</Fact>
        <Fact label="Experience">{partner.experienceYears} year(s)</Fact>
        <Fact label="KYC">{partner.kyc?.status ?? 'Not submitted'}</Fact>
        <Fact label="Services enabled">{partner.skillCount}</Fact>
        <Fact label="Takes orders">{partner.isAvailable ? 'Yes' : 'No'}</Fact>
        {partner.isBlockedForNegative && <Fact label="Wallet">Blocked (negative balance)</Fact>}
        {partner.dueAmount > 0 && <Fact label="Owes the platform"><span className="text-[#d64545]">{formatTaka(partner.dueAmount)}</span></Fact>}
        {partner.bio && <p className="mt-[8px] text-[14px] font-medium leading-relaxed text-ink">{partner.bio}</p>}
      </Section>

      {duePayments.length > 0 && (
<<<<<<< Updated upstream
        <Section title={`পে হিস্ট্রি (ডিউ পরিশোধ) · ${duePayments.length}`}>
=======
        <Section title={`Payment history (dues paid) · ${duePayments.length}`}>
>>>>>>> Stashed changes
          <DuePaymentHistory payments={duePayments} onDecide={(id, isReceived) => decideCash.mutate({ id, isReceived })} isDeciding={decideCash.isPending} />
        </Section>
      )}
      <Section title={`Orders · ${partner.totalCompletedOrders} completed`}>
        <OrderCounts byStatus={partner.ordersByStatus} />
      </Section>

      <Section title={`Client reviews · ${partner.reviews.length}`}>
        <ModeratedReviewList reviews={partner.reviews} />
      </Section>

      <Section title="Areas served">
        {partner.areas.length === 0 ? (
          <p className="text-[14px] font-medium text-[#d64545]">No area chosen: this partner gets no new orders.</p>
        ) : (
          <p className="flex flex-wrap gap-[6px]">
            {partner.areas.map((area) => (
              <span key={area.upazilaId} className="rounded-full bg-surface px-[10px] py-[3px] text-[12px] font-semibold text-ink">{area.name ?? area.upazilaId}</span>
            ))}
          </p>
        )}
      </Section>

      <Section title={`Specialists · ${partner.specialists.length}`}>
        {/* A permanent (company) partner works alone, so no Add there. */}
        {!partner.isCompanyEmployee &&
          (isAdding ? (
            <StaffAddSpecialistForm adminId={adminId} partnerUserId={partnerUserId} onClose={() => setIsAdding(false)} />
          ) : (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="mb-[10px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink"
            >
<<<<<<< Updated upstream
              + স্পেশালিস্ট যোগ করুন
=======
              + Add a specialist
>>>>>>> Stashed changes
            </button>
          ))}
        {partner.specialists.length === 0 && <p className="text-[14px] font-medium text-muted">No specialists yet.</p>}
        <ul className="flex flex-col gap-[10px]">
          {partner.specialists.map((specialist) => (
            <li key={specialist.id} className="rounded-[10px] bg-surface p-[10px]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {specialist.name || 'Unnamed'}
                  {specialist.username && <span className="font-medium text-muted"> @{specialist.username}</span>}
                </p>
                <span className="flex shrink-0 items-center gap-[8px]">
                  <StatusBadges status={specialist.status} isRestricted={false} />
                  {specialist.profileId && (
                    <button
                      type="button"
                      disabled={removeSpecialist.isPending}
                      onClick={() => askRemove(specialist.profileId!, specialist.name || specialist.mobileNumber)}
                      className="cursor-pointer text-[12px] font-semibold text-[#d64545] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                    >
<<<<<<< Updated upstream
                      সরান
=======
                      Remove
>>>>>>> Stashed changes
                    </button>
                  )}
                </span>
              </div>
              <p className="mt-[2px] text-[13px] font-medium text-muted">{specialist.mobileNumber}</p>
              <p className="text-[12px] font-medium text-muted">Last login: {specialist.lastLoginAt ? formatDate(specialist.lastLoginAt) : 'never'}</p>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
