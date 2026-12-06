'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { OfferedServicesView, ServiceAreasView } from '@/components/modals/profile/ProviderOfferingsView';
import { ReviewList } from '@/components/super-app/reviews/ReviewList';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { publicProfileService } from '@/services/public-profile.service';
import { LevelPill } from '@/components/super-app/provider/earnings/LevelTab';

import { LoadingState } from '@/components/ui/BrandLoader';
const ROLE_LABELS: Record<string, string> = {
  CUSTOMER: 'Customer',
  PROVIDER: 'Provider',
  TECHNICIAN: 'Technician',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  HR: 'HR',
  COUNSELOR: 'Counselor',
};

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-[4px] rounded-[12px] bg-surface px-[8px] py-[14px] text-center">
      <span className="text-[20px] font-semibold tracking-[-0.4px] text-ink">{value}</span>
      <span className="text-[12px] font-medium text-muted">{label}</span>
    </div>
  );
}

/*
 * WhatsApp's contact info: tapping a sender's name in a chat opens who they are on the right: photo, name, role,
 * where they live, rating, completed orders, the services they offer and where (providers), and their reviews.
 * The backend only answers for people who share an order with the viewer, and for staff.
 */
export function UserProfilePanel({ viewerId, userId, onClose }: { viewerId: string; userId: string; onClose: () => void }) {
  // The viewer's id is in the key, so one account never reads another's cached answer.
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-profile', viewerId, userId],
    queryFn: () => publicProfileService.get(userId),
    staleTime: 30_000,
  });
  const { districts, upazilas } = useLocationOptions(data?.districtId ?? null);
  const place = [upazilas.find((upazila) => upazila.id === data?.upazilaId)?.bnName, districts.find((district) => district.id === data?.districtId)?.bnName]
    .filter(Boolean)
    .join(', ');

  const offered = useMemo(
    () => (data?.services ?? []).map((service) => ({ id: service.id, label: service.nameBn || service.name, mainServiceId: service.mainServiceId, mainServiceName: service.mainServiceName })),
    [data],
  );
  const offersWork = data?.role === 'PROVIDER' || data?.role === 'TECHNICIAN';

  return (
    <SidePanelShell title="Profile" onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">এই প্রোফাইল দেখা যাচ্ছে না।</p>}
      {data && (
        <div className="flex w-full flex-col gap-[24px] pb-[24px]">
          <div className="flex flex-col items-center gap-[8px] text-center">
            <ProfilePhoto photoUrl={data.profilePhoto} />
            <h3 className="text-[20px] font-semibold tracking-[-0.4px] text-ink">{data.name || 'Unnamed'}</h3>
            {/* A provider shows their level ("টপ রেটেড প্রোভাইডার", "নতুন প্রোভাইডার"...), which already says "provider". */}
            {data.role === 'PROVIDER' && data.level ? (
              <LevelPill level={data.level} />
            ) : (
              <span className="rounded-full bg-secondary/40 px-[12px] py-[2px] text-[13px] font-semibold text-ink">{ROLE_LABELS[data.role] ?? data.role}</span>
            )}
            {place && <span className="text-[13px] font-medium text-muted">{place}</span>}
          </div>

          {data.stats && (
            <div className="grid grid-cols-2 gap-[8px]">
              <Stat value={data.stats.rating > 0 ? `★ ${data.stats.rating.toFixed(1)}` : 'New'} label={`রেটিং (${data.stats.count})`} />
              <Stat value={String(data.stats.completedOrders)} label="সম্পন্ন অর্ডার" />
            </div>
          )}

          {offersWork && <OfferedServicesView title="Services" services={offered} isLoading={false} emptyText="No service added yet." />}
          {data.role === 'PROVIDER' && <ServiceAreasView title="Service areas" areas={data.areas} isLoading={false} emptyText="No service area added yet." />}

          {data.stats && (
            <section className="flex w-full flex-col gap-[12px] border-t border-line pt-[24px]">
              <h4 className="text-[16px] font-semibold text-ink">রিভিউ</h4>
              <ReviewList reviews={data.stats.reviews} emptyText="এখনো কোনো রিভিউ নেই।" />
            </section>
          )}
        </div>
      )}
    </SidePanelShell>
  );
}
