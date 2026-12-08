import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useState } from 'react';
import { useRemoveProviderTechnician } from '@/hooks/useAdminMember';
import { StaffAddTechnicianForm } from './StaffAddTechnicianForm';
import { useDecideDueCash, useProviderDuePayments } from '@/hooks/useDueCash';
import { DuePaymentHistory } from '../../provider/earnings/DuePaymentHistory';
import { MemberDetails } from '@/types/admin-member.types';
import type { ProviderLevel } from '@/types/provider-earnings.types';
import { LEVEL_LABEL } from '../../provider/earnings/earnings-format';
import { Fact, OrderCounts, Section, StatusBadges, formatDate } from './MemberParts';
import { ModeratedReviewList } from './ModeratedReviewList';

/* A provider: business info, standing, areas, and the technicians who work under them. */
export function ProviderSections({
  provider,
  adminId,
  providerUserId,
}: {
  provider: NonNullable<MemberDetails['provider']>;
  adminId: string;
  /** The provider's user id: every office staff may add a technician to their team or take one out (owner, 2026-12-09). */
  providerUserId: string;
}) {
  const removeTechnician = useRemoveProviderTechnician(adminId, providerUserId);
  const [isAdding, setIsAdding] = useState(false);
  // What they paid the company for their due, online and in cash (owner, 2026-12-09).
  const { data: duePayments = [] } = useProviderDuePayments(adminId, providerUserId);
  const decideCash = useDecideDueCash(adminId, null);
  const askRemove = (profileId: string, name: string) => {
    if (window.confirm(`${name}-কে এই প্রোভাইডারের টিম থেকে সরাবেন? অ্যাকাউন্ট থাকবে, শুধু এই প্রোভাইডারের অধীনে আর থাকবে না।`)) removeTechnician.mutate(profileId);
  };
  return (
    <>
      <Section title="Provider">
        {provider.companyName && <Fact label="Company">{provider.companyName}</Fact>}
        <Fact label="Level">{LEVEL_LABEL[provider.level as ProviderLevel] ?? provider.level}</Fact>
        <Fact label="Rating">{provider.rating > 0 ? `★ ${provider.rating.toFixed(1)}` : 'New'}</Fact>
        <Fact label="Experience">{provider.experienceYears} year(s)</Fact>
        <Fact label="KYC">{provider.kyc?.status ?? 'Not submitted'}</Fact>
        <Fact label="Services enabled">{provider.skillCount}</Fact>
        <Fact label="Takes orders">{provider.isAvailable ? 'Yes' : 'No'}</Fact>
        {provider.isBlockedForNegative && <Fact label="Wallet">Blocked (negative balance)</Fact>}
        {provider.dueAmount > 0 && <Fact label="Owes the platform"><span className="text-[#d64545]">{formatTaka(provider.dueAmount)}</span></Fact>}
        {provider.bio && <p className="mt-[8px] text-[14px] font-medium leading-relaxed text-ink">{provider.bio}</p>}
      </Section>

      {duePayments.length > 0 && (
        <Section title={`পে হিস্ট্রি (ডিউ পরিশোধ) · ${duePayments.length}`}>
          <DuePaymentHistory payments={duePayments} onDecide={(id, isReceived) => decideCash.mutate({ id, isReceived })} isDeciding={decideCash.isPending} />
        </Section>
      )}
      <Section title={`Orders · ${provider.totalCompletedOrders} completed`}>
        <OrderCounts byStatus={provider.ordersByStatus} />
      </Section>

      <Section title={`Customer reviews · ${provider.reviews.length}`}>
        <ModeratedReviewList reviews={provider.reviews} />
      </Section>

      <Section title="Areas served">
        {provider.areas.length === 0 ? (
          <p className="text-[14px] font-medium text-[#d64545]">No area chosen: this provider gets no new orders.</p>
        ) : (
          <p className="flex flex-wrap gap-[6px]">
            {provider.areas.map((area) => (
              <span key={area.upazilaId} className="rounded-full bg-surface px-[10px] py-[3px] text-[12px] font-semibold text-ink">{area.name ?? area.upazilaId}</span>
            ))}
          </p>
        )}
      </Section>

      <Section title={`Technicians · ${provider.technicians.length}`}>
        {/* A permanent (company) provider works alone, so no Add there. */}
        {!provider.isCompanyEmployee &&
          (isAdding ? (
            <StaffAddTechnicianForm adminId={adminId} providerUserId={providerUserId} onClose={() => setIsAdding(false)} />
          ) : (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="mb-[10px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink"
            >
              + টেকনিশিয়ান যোগ করুন
            </button>
          ))}
        {provider.technicians.length === 0 && <p className="text-[14px] font-medium text-muted">No technicians yet.</p>}
        <ul className="flex flex-col gap-[10px]">
          {provider.technicians.map((technician) => (
            <li key={technician.id} className="rounded-[10px] bg-surface p-[10px]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {technician.name || 'Unnamed'}
                  {technician.username && <span className="font-medium text-muted"> @{technician.username}</span>}
                </p>
                <span className="flex shrink-0 items-center gap-[8px]">
                  <StatusBadges status={technician.status} isRestricted={false} />
                  {technician.profileId && (
                    <button
                      type="button"
                      disabled={removeTechnician.isPending}
                      onClick={() => askRemove(technician.profileId!, technician.name || technician.mobileNumber)}
                      className="cursor-pointer text-[12px] font-semibold text-[#d64545] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      সরান
                    </button>
                  )}
                </span>
              </div>
              <p className="mt-[2px] text-[13px] font-medium text-muted">{technician.mobileNumber}</p>
              <p className="text-[12px] font-medium text-muted">Last login: {technician.lastLoginAt ? formatDate(technician.lastLoginAt) : 'never'}</p>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
